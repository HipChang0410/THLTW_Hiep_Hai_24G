<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Chuẩn hóa bảng members theo Bài giảng Phần 3 (full_name, reset_token, reset_expires)
        if (Schema::hasColumn('members', 'name') && ! Schema::hasColumn('members', 'full_name')) {
            Schema::table('members', function (Blueprint $table) {
                $table->renameColumn('name', 'full_name');
            });
        }

        Schema::table('members', function (Blueprint $table) {
            if (! Schema::hasColumn('members', 'reset_token')) {
                $table->string('reset_token', 100)->nullable()->after('avatar');
            }

            if (! Schema::hasColumn('members', 'reset_expires')) {
                $table->dateTime('reset_expires')->nullable()->after('reset_token');
            }
        });

        // 2. Chuẩn hóa bảng admins theo Bài giảng Phần 3 (username, full_name, email nullable, last_login, chỉ có created_at)
        if (Schema::hasColumn('admins', 'name') && ! Schema::hasColumn('admins', 'full_name')) {
            Schema::table('admins', function (Blueprint $table) {
                $table->renameColumn('name', 'full_name');
            });
        }

        if (! Schema::hasColumn('admins', 'username')) {
            Schema::table('admins', function (Blueprint $table) {
                $table->string('username', 80)->nullable()->after('id');
            });

            // Điền username cho dữ liệu admin cũ (nếu có) trước khi đặt NOT NULL + UNIQUE
            $existingAdmins = DB::table('admins')->select('id', 'email', 'role')->get();
            $usedUsernames = [];

            foreach ($existingAdmins as $admin) {
                $base = $admin->email
                    ? preg_replace('/[^a-zA-Z0-9_-]/', '_', explode('@', $admin->email)[0])
                    : 'admin_' . $admin->id;
                $base = substr($base ?: 'admin_' . $admin->id, 0, 70);

                $candidate = $base;
                $suffix = 1;
                while (in_array($candidate, $usedUsernames, true)) {
                    $candidate = $base . '_' . $suffix;
                    $suffix++;
                }
                $usedUsernames[] = $candidate;

                $update = ['username' => $candidate];
                if (! in_array($admin->role, ['admin', 'editor', 'sale'], true)) {
                    $update['role'] = 'admin';
                }

                DB::table('admins')->where('id', $admin->id)->update($update);
            }

            Schema::table('admins', function (Blueprint $table) {
                $table->string('username', 80)->nullable(false)->change();
                $table->unique('username');
            });
        }

        Schema::table('admins', function (Blueprint $table) {
            $table->string('email', 150)->nullable()->change();

            if (! Schema::hasColumn('admins', 'last_login')) {
                $table->dateTime('last_login')->nullable()->after('status');
            }
        });

        $columnsToDrop = array_values(array_filter(
            ['phone', 'avatar', 'updated_at'],
            fn (string $column) => Schema::hasColumn('admins', $column)
        ));

        if ($columnsToDrop !== []) {
            Schema::table('admins', function (Blueprint $table) use ($columnsToDrop) {
                $table->dropColumn($columnsToDrop);
            });
        }
    }

    public function down(): void
    {
        Schema::table('members', function (Blueprint $table) {
            $drop = array_values(array_filter(
                ['reset_token', 'reset_expires'],
                fn (string $column) => Schema::hasColumn('members', $column)
            ));
            if ($drop !== []) {
                $table->dropColumn($drop);
            }
        });

        if (Schema::hasColumn('members', 'full_name') && ! Schema::hasColumn('members', 'name')) {
            Schema::table('members', function (Blueprint $table) {
                $table->renameColumn('full_name', 'name');
            });
        }

        Schema::table('admins', function (Blueprint $table) {
            if (Schema::hasColumn('admins', 'username')) {
                $table->dropUnique(['username']);
                $table->dropColumn('username');
            }
            if (Schema::hasColumn('admins', 'last_login')) {
                $table->dropColumn('last_login');
            }
            if (! Schema::hasColumn('admins', 'phone')) {
                $table->string('phone', 20)->nullable();
            }
            if (! Schema::hasColumn('admins', 'avatar')) {
                $table->string('avatar')->nullable();
            }
            if (! Schema::hasColumn('admins', 'updated_at')) {
                $table->timestamp('updated_at')->nullable();
            }
        });

        if (Schema::hasColumn('admins', 'full_name') && ! Schema::hasColumn('admins', 'name')) {
            Schema::table('admins', function (Blueprint $table) {
                $table->renameColumn('full_name', 'name');
            });
        }
    }
};
