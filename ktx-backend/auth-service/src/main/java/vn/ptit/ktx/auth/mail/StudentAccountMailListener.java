package vn.ptit.ktx.auth.mail;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import vn.ptit.ktx.auth.event.StudentAccountsCreatedEvent;
import vn.ptit.ktx.auth.event.StudentAccountsCreatedEvent.Credential;

@Slf4j
@Component
@ConditionalOnProperty(name = "account-mail.mock", havingValue = "false")
@RequiredArgsConstructor
public class StudentAccountMailListener {

    private static final String SUBJECT = "[KTX PTIT] Thông tin tài khoản sinh viên";

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final AccountMailProperties properties;

    @Async
    @TransactionalEventListener
    public void onAccountsCreated(StudentAccountsCreatedEvent event) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            log.warn("Mail sender is not configured, skipped {} account emails", event.credentials().size());
            return;
        }
        for (Credential credential : event.credentials()) {
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
                helper.setFrom(properties.from());
                helper.setTo(credential.email());
                helper.setSubject(SUBJECT);
                helper.setText(buildBody(credential));
                mailSender.send(message);
            } catch (MessagingException | MailException ex) {
                log.error("Failed to send account email to {}: {}", credential.email(), ex.getMessage());
            }
        }
    }

    private String buildBody(Credential credential) {
        return """
                Xin chào %s,

                Tài khoản truy cập hệ thống Ký túc xá PTIT của bạn đã được tạo.

                Tên đăng nhập: %s
                Mật khẩu: %s

                Đăng nhập tại: %s

                Vui lòng không chia sẻ mật khẩu này cho người khác.

                Trân trọng,
                Ban quản lý Ký túc xá PTIT
                """.formatted(credential.fullName(), credential.username(), credential.rawPassword(),
                properties.loginUrl());
    }
}
