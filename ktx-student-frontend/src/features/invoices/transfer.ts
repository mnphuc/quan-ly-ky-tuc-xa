import type { Invoice } from '@/types'

const demo = import.meta.env.VITE_TRANSFER_DEMO !== 'false'

export const transfer = {
  demo,
  bankBin: demo ? '000000' : String(import.meta.env.VITE_TRANSFER_BANK_BIN ?? '').trim(),
  account: demo ? '0000000000' : String(import.meta.env.VITE_TRANSFER_ACCOUNT ?? '').trim(),
  bankName: demo ? 'Ngân hàng mô phỏng' : String(import.meta.env.VITE_TRANSFER_BANK_NAME ?? '').trim(),
  holder: demo ? 'BAN QUAN LY KTX PTIT' : String(import.meta.env.VITE_TRANSFER_HOLDER ?? '').trim(),
}

export const transferConfigured = demo || (
  /^\d{6}$/.test(transfer.bankBin) && transfer.bankBin !== '000000' &&
  /^\d{4,19}$/.test(transfer.account) && !/^0+$/.test(transfer.account) &&
  !!transfer.bankName && !!transfer.holder
)

export function canShowTransfer(invoice: Invoice) {
  const amount = Number(invoice.totalAmount)
  return transferConfigured && invoice.status !== 'PAID' && Number.isSafeInteger(amount) && amount > 0
}
