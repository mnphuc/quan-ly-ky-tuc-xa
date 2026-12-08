package vn.ptit.ktx.auth.service.impl;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.auth.dto.request.StudentAccountRequest;
import vn.ptit.ktx.auth.dto.response.StudentAccountResult;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.entity.User;
import vn.ptit.ktx.auth.event.StudentAccountsCreatedEvent;
import vn.ptit.ktx.auth.event.StudentAccountsCreatedEvent.Credential;
import vn.ptit.ktx.auth.repository.UserRepository;
import vn.ptit.ktx.auth.service.PasswordGenerator;
import vn.ptit.ktx.auth.service.StudentAccountService;

@Service
@RequiredArgsConstructor
public class StudentAccountServiceImpl implements StudentAccountService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordGenerator passwordGenerator;
    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public void deleteAccount(Long userId) {
        userRepository.findById(userId)
                .filter(user -> user.getRole() == Role.STUDENT)
                .ifPresent(userRepository::delete);
    }

    @Override
    @Transactional
    public List<StudentAccountResult> createAccounts(List<StudentAccountRequest> requests) {
        List<String> usernames = requests.stream().map(r -> r.getStudentCode().trim()).toList();
        List<String> emails = requests.stream().map(r -> normalizeEmail(r.getEmail())).toList();
        Set<String> takenUsernames = new HashSet<>(userRepository.findExistingUsernames(usernames));
        Set<String> takenEmails = new HashSet<>(userRepository.findExistingEmails(emails));

        List<StudentAccountResult> results = new ArrayList<>();
        List<Credential> credentials = new ArrayList<>();
        for (int i = 0; i < requests.size(); i++) {
            String username = usernames.get(i);
            String email = emails.get(i);
            if (!takenUsernames.add(username)) {
                results.add(StudentAccountResult.failed(username, "Tài khoản với mã SV này đã tồn tại"));
                continue;
            }
            if (!takenEmails.add(email)) {
                results.add(StudentAccountResult.failed(username, "Email đã được sử dụng bởi tài khoản khác"));
                continue;
            }
            String rawPassword = passwordGenerator.generate();
            User user = new User();
            user.setUsername(username);
            user.setPassword(passwordEncoder.encode(rawPassword));
            user.setFullName(requests.get(i).getFullName().trim());
            user.setEmail(email);
            user.setRole(Role.STUDENT);
            user.setEnabled(true);
            User saved = userRepository.save(user);
            results.add(StudentAccountResult.created(username, saved.getId()));
            credentials.add(new Credential(email, user.getFullName(), username, rawPassword));
        }
        userRepository.flush();
        if (!credentials.isEmpty()) {
            eventPublisher.publishEvent(new StudentAccountsCreatedEvent(credentials));
        }
        return results;
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
