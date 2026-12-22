package com.mobileapp.backend.groups;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.mobileapp.backend.common.CurrentUser;

@RestController
@RequestMapping("/api/groups")
public class GroupController {
    private final CurrentUser currentUser;
    private final GroupService groups;

    public GroupController(CurrentUser currentUser, GroupService groups) {
        this.currentUser = currentUser;
        this.groups = groups;
    }

    public record CreateRequest(
            @NotBlank(message = "グループ名を入力してください")
            @Size(max = 20, message = "グループ名は20文字以内で入力してください") String name,
            @NotEmpty(message = "招待する人を1人以上指定してください")
            List<@NotBlank(message = "相手のユーザーIDを入力してください") String> userCodes) {}

    public record InviteRequest(@NotBlank(message = "相手のユーザーIDを入力してください") String userCode) {}

    public record PermissionRequest(
            @NotBlank(message = "メンバーを指定してください") String userCode,
            @NotNull(message = "招待権限を指定してください") Boolean canInvite) {}

    @GetMapping
    public List<GroupResponse> list() {
        return groups.list(currentUser.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void create(@Valid @RequestBody CreateRequest request) {
        groups.create(currentUser.id(), request.name(), request.userCodes());
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void invite(@PathVariable long id, @Valid @RequestBody InviteRequest request) {
        groups.invite(currentUser.id(), id, request.userCode());
    }

    @PutMapping("/{id}/permission")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void permission(@PathVariable long id, @Valid @RequestBody PermissionRequest request) {
        groups.changePermission(currentUser.id(), id, request.userCode(), request.canInvite());
    }

    @DeleteMapping("/{id}/membership")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@PathVariable long id) {
        groups.leave(currentUser.id(), id);
    }
}
