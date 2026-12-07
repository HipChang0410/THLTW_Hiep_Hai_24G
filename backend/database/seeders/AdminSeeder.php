<?php

namespace Database\Seeders;

use App\Models\Admin;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        // updateOrCreate: chạy lại nhiều lần không bị trùng username
        Admin::updateOrCreate(
            ['username' => 'admin'],
            [
                'password'  => '123456',
                'full_name' => 'Quản trị viên',
                'email'     => 'admin@thltw.local',
                'role'      => 'admin',
                'status'    => 1,
            ],
        );
    }
}
