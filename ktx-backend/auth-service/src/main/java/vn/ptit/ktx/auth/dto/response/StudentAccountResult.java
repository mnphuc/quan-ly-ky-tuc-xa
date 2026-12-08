package vn.ptit.ktx.auth.dto.response;

public record StudentAccountResult(String studentCode, Long userId, String error) {

    public static StudentAccountResult created(String studentCode, Long userId) {
        return new StudentAccountResult(studentCode, userId, null);
    }

    public static StudentAccountResult failed(String studentCode, String error) {
        return new StudentAccountResult(studentCode, null, error);
    }
}
