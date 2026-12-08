export function passwordRecoveryError(error: {code?: string; status?: number}) {
  if (error.code === 'email_address_not_authorized') return 'Website chưa gửi được email đến địa chỉ này. Vui lòng liên hệ quản trị viên để được hỗ trợ.';
  if (error.status === 429 || ['over_email_send_rate_limit', 'over_request_rate_limit'].includes(error.code || '')) return 'Đã vượt giới hạn gửi yêu cầu. Vui lòng chờ một lúc rồi thử lại.';
  return 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau hoặc liên hệ hỗ trợ nếu lỗi tiếp diễn.';
}

// Never log provider messages, email addresses, redirect URLs, tokens or passwords.
export function safeAuthDiagnostic(error: {code?: string; status?: number}) {
  const status=error.status;
  return {event:'password_recovery_failed',code:/^[a-z0-9_]{1,80}$/.test(error.code || '')?error.code:'unknown',
    status:typeof status==='number'&&Number.isInteger(status)&&status>=400&&status<=599?status:undefined};
}
