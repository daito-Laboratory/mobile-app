package com.mobileapp.backend.notification;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（NotificationService をモックに置き換える）
@WebMvcTest(NotificationController.class)
@Import(CurrentUser.class)
class NotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private NotificationService notificationService;

    @Test
    void 自分宛てのお知らせを返す() throws Exception {
        when(notificationService.getNotifications(1L)).thenReturn(List.of(
                new NotificationItem(5L, "TRANSFER_RECEIVED",
                        new NotificationItem.Sender("bob", "Bob"), 500L, false, OffsetDateTime.now(), null, null,
                        "昨日のランチ代"),
                new NotificationItem(4L, "PAYMENT_REQUESTED",
                        new NotificationItem.Sender("carol", "Carol"), 300L, true, OffsetDateTime.now(),
                        new NotificationItem.PaymentRequestInfo(7L, false), null, null),
                new NotificationItem(3L, "GROUP_ADDED",
                        new NotificationItem.Sender("dave", "Dave"), null, true, OffsetDateTime.now(), null,
                        new NotificationItem.GroupInfo(9L, "旅行", true), null)));

        mockMvc.perform(get("/api/notifications").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(5))
                .andExpect(jsonPath("$[0].type").value("TRANSFER_RECEIVED"))
                .andExpect(jsonPath("$[0].sender.userCode").value("bob"))
                .andExpect(jsonPath("$[0].sender.displayName").value("Bob"))
                .andExpect(jsonPath("$[0].sender.id").doesNotExist())
                .andExpect(jsonPath("$[0].amount").value(500))
                .andExpect(jsonPath("$[0].read").value(false))
                .andExpect(jsonPath("$[0].createdAt").exists())
                .andExpect(jsonPath("$[0].paymentRequest").isEmpty())
                .andExpect(jsonPath("$[0].memo").value("昨日のランチ代"))
                .andExpect(jsonPath("$[1].type").value("PAYMENT_REQUESTED"))
                .andExpect(jsonPath("$[1].paymentRequest.id").value(7))
                .andExpect(jsonPath("$[1].paymentRequest.paid").value(false))
                .andExpect(jsonPath("$[1].group").isEmpty())
                .andExpect(jsonPath("$[2].type").value("GROUP_ADDED"))
                .andExpect(jsonPath("$[2].amount").isEmpty())
                .andExpect(jsonPath("$[2].group.id").value(9))
                .andExpect(jsonPath("$[2].group.name").value("旅行"))
                .andExpect(jsonPath("$[2].group.joined").value(true));
    }

    @Test
    void 未読の件数を返す() throws Exception {
        when(notificationService.countUnread(1L)).thenReturn(2L);

        mockMvc.perform(get("/api/notifications/unread-count").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(2));
    }

    @Test
    void 押しても進めないお知らせを既読にすると204() throws Exception {
        mockMvc.perform(post("/api/notifications/read-without-link").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());

        verify(notificationService).markReadWithoutLink(1L);
    }

    @Test
    void お知らせを1件既読にすると204() throws Exception {
        mockMvc.perform(post("/api/notifications/5/read").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());

        verify(notificationService).markRead(1L, 5L);
    }

    @Test
    void 見つからないお知らせを既読にすると404() throws Exception {
        doThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "お知らせが見つかりません"))
                .when(notificationService).markRead(1L, 5L);

        mockMvc.perform(post("/api/notifications/5/read").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNotFound());
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/notifications"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notifications/unread-count"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/notifications/read-without-link"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/notifications/5/read"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(notificationService);
    }
}
