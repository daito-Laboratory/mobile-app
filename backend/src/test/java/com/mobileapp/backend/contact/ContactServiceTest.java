package com.mobileapp.backend.contact;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;

// DB なしで動くテスト（ContactRepository をモックに置き換える）
class ContactServiceTest {

    @Test
    void 本人の相手を最大50人まで返す() {
        ContactRepository repository = mock(ContactRepository.class);
        List<Contact> contacts = List.of(new Contact("bob", "Bob"));
        when(repository.findContacts(1L, 50)).thenReturn(contacts);

        assertThat(new ContactService(repository).getContacts(1L)).isEqualTo(contacts);
    }
}
