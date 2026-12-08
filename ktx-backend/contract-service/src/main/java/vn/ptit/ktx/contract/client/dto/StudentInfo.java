package vn.ptit.ktx.contract.client.dto;

import lombok.Data;

@Data
public class StudentInfo {

    private Long id;
    private String studentCode;
    private String fullName;
    private String gender;
}
