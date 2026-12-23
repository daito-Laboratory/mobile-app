package com.mobileapp.backend.groups;

import java.util.LinkedHashSet;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

import com.mobileapp.backend.notification.NotificationService;
import com.mobileapp.backend.user.UserService;

@Service
public class GroupService {
    private final GroupRepository groups;
    private final UserService users;
    private final NotificationService notifications;

    public GroupService(GroupRepository groups, UserService users, NotificationService notifications) {
        this.groups = groups;
        this.users = users;
        this.notifications = notifications;
    }

    public List<GroupResponse> list(long user) {
        return groups.list(user);
    }

    @Transactional
    public void create(long user, String name, List<String> codes) {
        var invitees = new LinkedHashSet<Long>();
        for (String code : codes) {
            if (!invitees.add(otherUser(user, code))) {
                throw new ResponseStatusException(BAD_REQUEST, "同じメンバーを複数回指定できません");
            }
        }
        long group = groups.create(name.strip(), user);
        groups.add(group, user);
        invitees.forEach(id -> {
            groups.add(group, id);
            notifications.notifyGroupAdded(id, group, user);
        });
    }

    private long otherUser(long user, String code) {
        long other = users.getUserByCode(code).id();
        if (user == other) {
            throw new ResponseStatusException(BAD_REQUEST, "自分自身は指定できません");
        }
        return other;
    }

    private record Access(boolean owner, boolean canInvite) {}

    private Access lock(long group, long user) {
        long owner = groups.lockOwner(group).orElseThrow(this::notFound);
        boolean allowed = groups.permission(group, user).orElseThrow(this::notFound);
        return new Access(owner == user, allowed);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(NOT_FOUND, "グループが見つかりません");
    }

    @Transactional
    public void invite(long user, long group, String code) {
        var access = lock(group, user);
        if (!access.owner() && !access.canInvite()) {
            throw new ResponseStatusException(FORBIDDEN, "招待する権限がありません");
        }
        long member = otherUser(user, code);
        if (!groups.add(group, member)) {
            throw new ResponseStatusException(CONFLICT, "すでに参加しているメンバーです");
        }
        notifications.notifyGroupAdded(member, group, user);
    }

    @Transactional
    public void changePermission(long user, long group, String code, boolean enabled) {
        if (!lock(group, user).owner()) {
            throw new ResponseStatusException(FORBIDDEN, "招待権限を変更できるのは管理者だけです");
        }
        if (!groups.setPermission(group, otherUser(user, code), enabled)) {
            throw new ResponseStatusException(NOT_FOUND, "メンバーが見つかりません");
        }
    }

    @Transactional
    public void leave(long user, long group) {
        var access = lock(group, user);
        groups.remove(group, user);
        if (access.owner()) {
            groups.succeedOrDelete(group);
        }
    }
}
