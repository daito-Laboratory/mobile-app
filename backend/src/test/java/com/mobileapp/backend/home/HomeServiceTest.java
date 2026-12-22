package com.mobileapp.backend.home;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.user.TestUsers;
import com.mobileapp.backend.user.UserService;

// DB なしで動くテスト（UserService・HomeRepository をモックに置き換える）
class HomeServiceTest {

    private UserService userService;
    private HomeRepository homeRepository;
    private HomeService service;

    @BeforeEach
    void setUp() {
        userService = mock(UserService.class);
        homeRepository = mock(HomeRepository.class);
        service = new HomeService(userService, homeRepository);
    }

    @Test
    void 自分の情報とよく取引する相手を最大5人まで返す() {
        when(userService.getUser(1L)).thenReturn(TestUsers.user(1L, "alice", "Alice"));
        List<FrequentPartner> partners = List.of(new FrequentPartner("bob", "Bob", 3));
        when(homeRepository.findFrequentPartners(1L, HomeService.FREQUENT_PARTNER_LIMIT)).thenReturn(partners);

        HomeService.HomeData home = service.getHome(1L);

        assertThat(home.user().getUserCode()).isEqualTo("alice");
        assertThat(home.frequentPartners()).isEqualTo(partners);
        assertThat(HomeService.FREQUENT_PARTNER_LIMIT).isEqualTo(5);
    }

    @Test
    void ユーザーがいなければ404で相手は探さない() {
        when(userService.getUser(99L))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーが見つかりません"));

        assertThatThrownBy(() -> service.getHome(99L))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(homeRepository, never()).findFrequentPartners(anyLong(), anyInt());
    }
}
