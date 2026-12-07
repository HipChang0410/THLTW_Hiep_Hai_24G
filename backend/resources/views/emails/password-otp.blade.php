<!DOCTYPE html>
<html lang="vi">
<body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
    <p>Xin chào <strong>{{ $fullName }}</strong>,</p>
    <p>Bạn vừa yêu cầu đổi mật khẩu tài khoản. Mã OTP của bạn là:</p>
    <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1d4ed8;">
        {{ $otp }}
    </p>
    <p>Mã có hiệu lực trong <strong>{{ $minutes }} phút</strong>. Không chia sẻ mã này cho bất kỳ ai.</p>
    <p>Nếu bạn không thực hiện yêu cầu này, có thể mật khẩu của bạn đã bị lộ — hãy đổi mật khẩu ngay.</p>
</body>
</html>
