package com.mobileapp.backend.groups;

import java.util.List;

public record GroupResponse(long id, String name, List<Member> members) {
    public record Member(String userCode, String displayName, boolean owner, boolean self, boolean canInvite) {}
}
