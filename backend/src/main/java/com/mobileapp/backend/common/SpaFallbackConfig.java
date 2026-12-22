package com.mobileapp.backend.common;

import java.io.IOException;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * 画面の URL（/login、/pay/123 など）を直接開いたときにも、画面（index.html）を返す。
 *
 * 画面のファイルは index.html の1つだけで、/login などはブラウザの中で React Router が切り替えている。
 * 開発中は Vite が同じことをしているが、開発環境（Docker）では Spring Boot が画面を返すので、ここで行う。
 * 画面のファイル（static/。Dockerfile でビルドして入れる）がなければ何もしない（各自の PC では今までどおり）。
 */
@Configuration
public class SpaFallbackConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        // JS・CSS・画像などのファイルがあれば、それを返す
                        Resource requested = location.createRelative(resourcePath);
                        if (requested.exists() && requested.isReadable()) {
                            return requested;
                        }
                        // API の URL と、ファイル名らしい URL（例: /assets/old.js）は画面にしない（今までどおり 404）
                        String lastSegment = resourcePath.substring(resourcePath.lastIndexOf('/') + 1);
                        if (resourcePath.startsWith("api/") || lastSegment.contains(".")) {
                            return null;
                        }
                        Resource index = location.createRelative("index.html");
                        return index.exists() && index.isReadable() ? index : null;
                    }
                });
    }
}
