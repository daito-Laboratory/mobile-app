package com.mobileapp.backend.contact;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

/** 相手の一覧 API。仕様は docs/contacts.md を参照。 */
@RestController
@RequestMapping("/api/contacts")
public class ContactController {

    private final ContactService contactService;
    private final CurrentUser currentUser;

    public ContactController(ContactService contactService, CurrentUser currentUser) {
        this.contactService = contactService;
        this.currentUser = currentUser;
    }

    /** ログイン中ユーザーが取引したことのある相手と、同じグループの人を返す。 */
    @GetMapping
    public List<Contact> list() {
        return contactService.getContacts(currentUser.id());
    }
}
