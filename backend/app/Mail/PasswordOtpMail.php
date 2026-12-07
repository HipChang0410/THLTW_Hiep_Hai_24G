<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PasswordOtpMail extends Mailable
{
    use Queueable, SerializesModels;

    // Thuộc tính public được tự động truyền sang view
    public function __construct(
        public string $fullName, // tên người nhận
        public string $otp,      // mã OTP gốc — chỉ xuất hiện trong email
        public int $minutes,     // thời hạn hiệu lực (phút)
    ) {}

    // Tiêu đề email
    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Mã OTP xác nhận đổi mật khẩu');
    }

    // Giao diện email: resources/views/emails/password-otp.blade.php
    public function content(): Content
    {
        return new Content(view: 'emails.password-otp');
    }
}
