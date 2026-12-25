package vn.ptit.ktx.gateway.config;

import java.net.URI;
import org.springframework.boot.autoconfigure.condition.ConditionalOnResource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.reactive.function.server.RequestPredicate;
import org.springframework.web.reactive.function.server.RequestPredicates;
import org.springframework.web.reactive.function.server.RouterFunction;
import org.springframework.web.reactive.function.server.RouterFunctions;
import org.springframework.web.reactive.function.server.ServerResponse;

@Configuration(proxyBeanMethods = false)
@ConditionalOnResource(resources = {"classpath:static/admin/index.html", "classpath:static/student/index.html"})
public class FrontendRoutes {

    @Bean
    RouterFunction<ServerResponse> portalRoutes() {
        RequestPredicate page = request -> !request.path().contains(".");
        return RouterFunctions.route()
                .GET("/", request -> ServerResponse.temporaryRedirect(URI.create("/student/")).build())
                .GET("/admin", request -> ServerResponse.temporaryRedirect(URI.create("/admin/")).build())
                .GET("/student", request -> ServerResponse.temporaryRedirect(URI.create("/student/")).build())
                .resource(RequestPredicates.path("/admin/**").and(page), new ClassPathResource("static/admin/index.html"))
                .resource(RequestPredicates.path("/student/**").and(page), new ClassPathResource("static/student/index.html"))
                .build();
    }
}
