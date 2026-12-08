package vn.ptit.ktx.contract.dto.response;

public record SignedDocument(String fileName, String contentType, byte[] data) {
}
