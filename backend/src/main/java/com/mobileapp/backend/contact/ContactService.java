package com.mobileapp.backend.contact;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 相手の一覧の業務ロジック。 */
@Service
public class ContactService {

    /** 一覧に出す最大人数（超えた分の人には、これまでどおりユーザーIDの入力で送れる） */
    public static final int CONTACT_LIMIT = 50;

    private final ContactRepository contactRepository;

    public ContactService(ContactRepository contactRepository) {
        this.contactRepository = contactRepository;
    }

    @Transactional(readOnly = true)
    public List<Contact> getContacts(long userId) {
        return contactRepository.findContacts(userId, CONTACT_LIMIT);
    }
}
