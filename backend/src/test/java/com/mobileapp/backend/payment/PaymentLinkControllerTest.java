package com.mobileapp.backend.payment;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.mobileapp.backend.common.CurrentUser;

@WebMvcTest(PaymentLinkController.class)
@Import(CurrentUser.class)
class PaymentLinkControllerTest {

    private static final PaymentLinkResponse LINK =
            new PaymentLinkResponse("abc", "alice", "Alice", 1500, false, true);

    @Autowired MockMvc mvc;
    @MockitoBean PaymentLinkService links;

    private static MockHttpServletRequestBuilder create(String amount) {
        return post("/api/payment-links").contentType(MediaType.APPLICATION_JSON).content("""
                {"amount":%s,"requestId":"f69449fb-ecb9-45cd-843c-b3472650c2cc"}
                """.formatted(amount));
    }

    @Test
    void 未ログインでは作成も表示も支払いもできない() throws Exception {
        mvc.perform(create("1500")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/payment-links/abc")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/payment-links/abc/pay")).andExpect(status().isUnauthorized());
        verifyNoInteractions(links);
    }

    @Test
    void リンクを作成して表示し支払える() throws Exception {
        when(links.create(eq(1L), any())).thenReturn(LINK);
        when(links.get(1, "abc")).thenReturn(LINK);
        mvc.perform(create("1500").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.token").value("abc"));
        mvc.perform(get("/api/payment-links/abc").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk()).andExpect(jsonPath("$.amount").value(1500));
        mvc.perform(post("/api/payment-links/abc/pay").sessionAttr(CurrentUser.SESSION_KEY, 2L))
                .andExpect(status().isNoContent());
        verify(links).pay(2, "abc");
    }

    @ParameterizedTest
    @ValueSource(strings = {"null", "0", "1.5", "100001"})
    void 範囲外や小数の金額を拒否する(String amount) throws Exception {
        mvc.perform(create(amount).sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isNotEmpty());
        verifyNoInteractions(links);
    }
}
