package vn.ptit.ktx.contract.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.ptit.ktx.contract.entity.ContractDocument;

public interface ContractDocumentRepository extends JpaRepository<ContractDocument, Long> {
}
