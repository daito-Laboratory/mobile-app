package com.mobileapp.backend.split;

import java.time.OffsetDateTime;
import java.util.List;

/** 割り勘の API の返事。人は userCode と displayName で表す（users.id は入れない） */
public final class SplitResponse {
    private SplitResponse() {}

    public record Person(String userCode, String displayName, boolean self) {}

    /** 割り勘の一覧の1行 */
    public record Summary(long id, String title, long total, int expenseCount, boolean confirmed) {}

    public record Created(long id) {}

    /** game は勝負の結果（勝負していなければ null）。勝負したあとの participants は、おごる人だけになる */
    public record Expense(long id, String purpose, long amount, Person payer, List<Person> participants, Game game) {}

    /** 勝負の結果。players は並び順（馬の番号・ルーレットのマスの順）、loser がおごる人 */
    public record Game(SplitGameKind kind, List<Player> players, Person loser) {}

    /** place は順位（1が1位。いちばん大きい人がおごる） */
    public record Player(Person person, int place) {}

    /** 1人分の結果。balance がプラスなら受け取る、マイナスなら払う */
    public record Share(Person person, long paid, long owed, long balance) {}

    public record Settlement(Person from, Person to, long amount) {}

    /** 確定したときに送った請求。from が to に amount 円払う。paid は払い終わったか */
    public record Request(Person from, Person to, long amount, boolean paid) {}

    /**
     * 自分が関わる割り勘の請求（履歴の「グループの請求」の1行）。
     * direction は SENT（自分が払う）か RECEIVED（自分が受け取る）。splitId は割り勘の番号で、もうグループにいなければ null（開けないため）
     */
    public record MyRequest(long id, String direction, String partnerName, String partnerUserCode, long amount,
            boolean paid, String groupName, String title, OffsetDateTime requestedAt, Long splitId) {}

    /**
     * members は今のグループのメンバー（入力欄で選べる人）。shares には、退会した人も支払いに出てくれば入る。
     * confirmed が true なら、requests に送った請求が入る（確定前は空）
     */
    public record Detail(long id, String title, long groupId, String groupName, boolean confirmed,
            List<Person> members, List<Expense> expenses, long total, List<Share> shares,
            List<Settlement> settlements, List<Request> requests) {}
}
