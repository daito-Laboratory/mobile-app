package com.mobileapp.backend.payment;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import com.mobileapp.backend.common.CurrentUser;

@WebMvcTest(PaymentController.class)
@Import(CurrentUser.class)
class PaymentControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean PaymentService payments;

    @Test
    void 未ログインでは承認できない() throws Exception {
        mvc.perform(post("/api/payment-requests/2/pay")).andExpect(status().isUnauthorized());
        verifyNoInteractions(payments);
    }

    @Test
    void 本人宛の請求を取得して承認できる() throws Exception {
        when(payments.pending(1)).thenReturn(List.of(new PaymentResponse(2, "bob", "Bob", 300, "昼食代")));
        mvc.perform(get("/api/payment-requests").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].userCode").value("bob"))
                .andExpect(jsonPath("$[0].memo").value("昼食代"));
        mvc.perform(post("/api/payment-requests/2/pay").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());
        verify(payments).pay(1, 2, null);
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "1.5", "100001"})
    void 範囲外や小数の請求を拒否する(String amount) throws Exception {
        mvc.perform(post("/api/payment-requests").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"payerUserCode":"bob","amount":%s,"requestId":"f69449fb-ecb9-45cd-843c-b3472650c2cc"}
                        """.formatted(amount)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isNotEmpty());
        verifyNoInteractions(payments);
    }
}
