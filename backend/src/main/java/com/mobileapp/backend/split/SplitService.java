package com.mobileapp.backend.split;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.split.SplitRepository.Person;

/** 割り勘：グループのメンバーだけが見たり入力したりできる（メンバーでなければ 404） */
@Service
public class SplitService {
    private final SplitRepository splits;

    public SplitService(SplitRepository splits) {
        this.splits = splits;
    }

    public List<SplitResponse.Summary> list(long user, long group) {
        requireMember(group, user);
        return splits.list(group);
    }

    @Transactional
    public SplitResponse.Created create(long user, long group, String title) {
        requireMember(group, user);
        return new SplitResponse.Created(splits.create(group, title.strip(), user));
    }

    public SplitResponse.Detail detail(long user, long split) {
        var info = findForMember(split, user);
        var members = splits.members(info.groupId());
        var expenses = splits.expenses(split);

        // 名前を出すための一覧（今のメンバーに、退会した人で支払いに出てくる人を足す）
        var people = new HashMap<Long, Person>();
        members.forEach(m -> people.put(m.id(), m));
        for (var e : expenses) {
            people.putIfAbsent(e.payer().id(), e.payer());
            e.participants().forEach(p -> people.putIfAbsent(p.id(), p));
        }

        var result = SplitCalculator.calculate(
                members.stream().map(Person::id).toList(),
                expenses.stream().map(e -> new SplitCalculator.Expense(e.payer().id(), e.amount(),
                        e.participants().stream().map(Person::id).toList())).toList());

        return new SplitResponse.Detail(info.id(), info.title(), info.groupId(), info.groupName(),
                members.stream().map(m -> out(m, user)).toList(),
                expenses.stream().map(e -> new SplitResponse.Expense(e.id(), e.purpose(), e.amount(),
                        out(e.payer(), user), e.participants().stream().map(p -> out(p, user)).toList())).toList(),
                expenses.stream().mapToLong(SplitRepository.ExpenseRow::amount).sum(),
                result.shares().stream().map(s -> new SplitResponse.Share(out(people.get(s.user()), user),
                        s.paid(), s.owed(), s.balance())).toList(),
                result.settlements().stream().map(s -> new SplitResponse.Settlement(
                        out(people.get(s.from()), user), out(people.get(s.to()), user), s.amount())).toList());
    }

    /** 支払いを足す。立て替えた人と割る人は、今のグループのメンバーから選ぶ */
    @Transactional
    public void addExpense(long user, long split, String purpose, long amount, String payerCode,
            List<String> participantCodes) {
        var people = resolve(findForMember(split, user), payerCode, participantCodes);
        long expense = splits.addExpense(split, people.payer(), amount, purpose.strip(), user);
        people.participants().forEach(p -> splits.addParticipant(expense, p));
    }

    /** 入力した支払いを直す（用途・金額・立て替えた人・割る人をすべて入れ替える） */
    @Transactional
    public void updateExpense(long user, long split, long expense, String purpose, long amount, String payerCode,
            List<String> participantCodes) {
        var people = resolve(findForMember(split, user), payerCode, participantCodes);
        if (!splits.updateExpense(split, expense, people.payer(), amount, purpose.strip())) {
            throw new ResponseStatusException(NOT_FOUND, "支払いが見つかりません");
        }
        splits.removeParticipants(expense);
        people.participants().forEach(p -> splits.addParticipant(expense, p));
    }

    private record People(long payer, Set<Long> participants) {}

    /** ユーザーIDを、今のグループのメンバーの users.id にする */
    private People resolve(SplitRepository.SplitInfo info, String payerCode, List<String> participantCodes) {
        Map<String, Long> byCode = new HashMap<>();
        splits.members(info.groupId()).forEach(m -> byCode.put(m.userCode(), m.id()));

        long payer = memberId(byCode, payerCode);
        var participants = new LinkedHashSet<Long>();
        for (String code : participantCodes) {
            if (!participants.add(memberId(byCode, code))) {
                throw new ResponseStatusException(BAD_REQUEST, "同じ人を複数回指定できません");
            }
        }
        return new People(payer, participants);
    }

    @Transactional
    public void deleteExpense(long user, long split, long expense) {
        findForMember(split, user);
        if (!splits.deleteExpense(split, expense)) {
            throw new ResponseStatusException(NOT_FOUND, "支払いが見つかりません");
        }
    }

    private void requireMember(long group, long user) {
        if (!splits.isMember(group, user)) {
            throw new ResponseStatusException(NOT_FOUND, "グループが見つかりません");
        }
    }

    private SplitRepository.SplitInfo findForMember(long split, long user) {
        var info = splits.find(split)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "割り勘が見つかりません"));
        if (!splits.isMember(info.groupId(), user)) {
            throw new ResponseStatusException(NOT_FOUND, "割り勘が見つかりません");
        }
        return info;
    }

    private static long memberId(Map<String, Long> byCode, String code) {
        Long id = byCode.get(code);
        if (id == null) {
            throw new ResponseStatusException(BAD_REQUEST, "グループのメンバーではない人は選べません");
        }
        return id;
    }

    private static SplitResponse.Person out(Person p, long self) {
        return new SplitResponse.Person(p.userCode(), p.displayName(), p.id() == self);
    }
}
