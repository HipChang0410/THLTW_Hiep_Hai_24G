<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Member;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Tạo tài khoản mẫu (Users, Admins, Members)
        User::updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name'     => 'Quản Trị Viên',
                'password' => bcrypt('12345678'),
            ]
        );

        Admin::updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name'     => 'Quản Trị Viên Hệ Thống',
                'password' => '12345678',
                'phone'    => '0901234567',
                'role'     => 'super_admin',
                'status'   => 1,
            ]
        );

        Admin::updateOrCreate(
            ['email' => 'admin.locked@gmail.com'],
            [
                'name'     => 'Quản Trị Viên Bị Khóa',
                'password' => '12345678',
                'phone'    => '0909999999',
                'role'     => 'admin',
                'status'   => 0,
            ]
        );

        Member::updateOrCreate(
            ['email' => 'member@gmail.com'],
            [
                'name'     => 'Nguyễn Văn Thành Viên',
                'password' => '12345678',
                'phone'    => '0912345678',
                'address'  => 'TP. Hồ Chí Minh',
                'status'   => 1,
            ]
        );

        Member::updateOrCreate(
            ['email' => 'member.locked@gmail.com'],
            [
                'name'     => 'Thành Viên Bị Khóa',
                'password' => '12345678',
                'phone'    => '0919999999',
                'address'  => 'Hà Nội',
                'status'   => 0,
            ]
        );

        // Xóa sạch dữ liệu cũ theo đúng thứ tự khóa ngoại (tương thích cả MySQL và SQLite)
        Schema::disableForeignKeyConstraints();
        Product::truncate();
        Category::truncate();
        Brand::truncate();
        Schema::enableForeignKeyConstraints();

        // 2. Tạo Danh mục (Categories) - Gốc & Con
        $catPhone = Category::create([
            'name'        => 'Điện thoại',
            'slug'        => 'dien-thoai',
            'description' => 'Điện thoại thông minh chính hãng',
            'image'       => 'categories/phone.png',
            'sort_order'  => 1,
            'status'      => 1,
        ]);

        $catIphone = Category::create([
            'parent_id'   => $catPhone->id,
            'name'        => 'iPhone',
            'slug'        => 'iphone',
            'description' => 'Các dòng điện thoại Apple iPhone',
            'sort_order'  => 1,
            'status'      => 1,
        ]);

        $catSamsung = Category::create([
            'parent_id'   => $catPhone->id,
            'name'        => 'Samsung Galaxy',
            'slug'        => 'samsung-galaxy',
            'description' => 'Các dòng điện thoại Samsung',
            'sort_order'  => 2,
            'status'      => 1,
        ]);

        $catLaptop = Category::create([
            'name'        => 'Laptop',
            'slug'        => 'laptop',
            'description' => 'Máy tính xách tay văn phòng và đồ họa',
            'image'       => 'categories/laptop.png',
            'sort_order'  => 2,
            'status'      => 1,
        ]);

        $catMacbook = Category::create([
            'parent_id'   => $catLaptop->id,
            'name'        => 'MacBook',
            'slug'        => 'macbook',
            'description' => 'Máy tính xách tay Apple cao cấp',
            'sort_order'  => 1,
            'status'      => 1,
        ]);

        $catGaming = Category::create([
            'parent_id'   => $catLaptop->id,
            'name'        => 'Laptop Gaming',
            'slug'        => 'laptop-gaming',
            'description' => 'Laptop cấu hình mạnh chơi game',
            'sort_order'  => 2,
            'status'      => 1,
        ]);

        $catAccessory = Category::create([
            'name'        => 'Phụ kiện',
            'slug'        => 'phu-kien',
            'description' => 'Phụ kiện công nghệ chính hãng',
            'image'       => 'categories/accessory.png',
            'sort_order'  => 3,
            'status'      => 1,
        ]);

        $catHeadphone = Category::create([
            'parent_id'   => $catAccessory->id,
            'name'        => 'Tai nghe',
            'slug'        => 'tai-nghe',
            'description' => 'Tai nghe không dây Bluetooth, chụp tai',
            'sort_order'  => 1,
            'status'      => 1,
        ]);

        $catCharger = Category::create([
            'parent_id'   => $catAccessory->id,
            'name'        => 'Sạc - Cáp',
            'slug'        => 'sac-cap',
            'description' => 'Củ sạc nhanh và dây cáp chất lượng cao',
            'sort_order'  => 2,
            'status'      => 1,
        ]);

        $catCase = Category::create([
            'parent_id'   => $catAccessory->id,
            'name'        => 'Ốp lưng & Bao da',
            'slug'        => 'op-lung-bao-da',
            'description' => 'Bảo vệ thiết bị chống va đập',
            'sort_order'  => 3,
            'status'      => 1,
        ]);

        // Danh mục ẩn để test lọc status = 1
        Category::create([
            'name'        => 'Hàng thanh lý',
            'slug'        => 'hang-thanh-ly',
            'description' => 'Danh mục tạm thời đóng',
            'sort_order'  => 99,
            'status'      => 0,
        ]);

        // 3. Tạo Thương hiệu (Brands)
        $brandApple = Brand::create([
            'name'        => 'Apple',
            'slug'        => 'apple',
            'image'       => 'brands/apple.png',
            'description' => 'Thương hiệu công nghệ hàng đầu thế giới từ Mỹ',
            'sort_order'  => 1,
            'status'      => 1,
        ]);

        $brandSamsung = Brand::create([
            'name'        => 'Samsung',
            'slug'        => 'samsung',
            'image'       => 'brands/samsung.png',
            'description' => 'Tập đoàn công nghệ điện tử hàng đầu Hàn Quốc',
            'sort_order'  => 2,
            'status'      => 1,
        ]);

        $brandSony = Brand::create([
            'name'        => 'Sony',
            'slug'        => 'sony',
            'image'       => 'brands/sony.png',
            'description' => 'Thiết bị âm thanh và công nghệ giải trí đỉnh cao',
            'sort_order'  => 3,
            'status'      => 1,
        ]);

        $brandXiaomi = Brand::create([
            'name'        => 'Xiaomi',
            'slug'        => 'xiaomi',
            'image'       => 'brands/xiaomi.png',
            'description' => 'Sản phẩm công nghệ thông minh giá tốt',
            'sort_order'  => 4,
            'status'      => 1,
        ]);

        $brandAsus = Brand::create([
            'name'        => 'Asus',
            'slug'        => 'asus',
            'image'       => 'brands/asus.png',
            'description' => 'Laptop gaming và linh kiện phần cứng',
            'sort_order'  => 5,
            'status'      => 1,
        ]);

        $brandAnker = Brand::create([
            'name'        => 'Anker',
            'slug'        => 'anker',
            'image'       => 'brands/anker.png',
            'description' => 'Thương hiệu phụ kiện sạc số 1 thế giới',
            'sort_order'  => 6,
            'status'      => 1,
        ]);

        // Thương hiệu ẩn để test lọc status = 1 (Brand::active())
        Brand::create([
            'name'        => 'Thương hiệu tạm ẩn',
            'slug'        => 'thuong-hieu-tam-an',
            'description' => 'Thương hiệu ngừng hợp tác để kiểm thử scopeActive',
            'sort_order'  => 99,
            'status'      => 0,
        ]);

        // 4. Tạo Sản phẩm mẫu (18 sản phẩm để kiểm thử phân trang 12 sp/trang)
        $productsData = [
            [
                'name'        => 'iPhone 16 Pro Max 256GB',
                'slug'        => 'iphone-16-pro-max-256gb',
                'category_id' => $catIphone->id,
                'brand_id'    => $brandApple->id,
                'price'       => 34990000,
                'sale_price'  => 32990000,
                'thumb'       => 'products/iphone-16-promax.jpg',
                'description' => 'Titan tự nhiên, chip A18 Pro, nút điều khiển camera mới',
                'qty'         => 50,
                'featured'    => 1,
            ],
            [
                'name'        => 'iPhone 16 128GB',
                'slug'        => 'iphone-16-128gb',
                'category_id' => $catIphone->id,
                'brand_id'    => $brandApple->id,
                'price'       => 22990000,
                'sale_price'  => 21490000,
                'thumb'       => 'products/iphone-16.jpg',
                'description' => 'Màu sắc sống động, camera 48MP sắc nét',
                'qty'         => 45,
                'featured'    => 1,
            ],
            [
                'name'        => 'iPhone 15 Pro 128GB',
                'slug'        => 'iphone-15-pro-128gb',
                'category_id' => $catIphone->id,
                'brand_id'    => $brandApple->id,
                'price'       => 26990000,
                'sale_price'  => 24490000,
                'thumb'       => 'products/iphone-15-pro.jpg',
                'description' => 'Khung viền titan, màn hình 120Hz ProMotion',
                'qty'         => 30,
                'featured'    => 0,
            ],
            [
                'name'        => 'Samsung Galaxy S24 Ultra 5G',
                'slug'        => 'samsung-galaxy-s24-ultra-5g',
                'category_id' => $catSamsung->id,
                'brand_id'    => $brandSamsung->id,
                'price'       => 31990000,
                'sale_price'  => 28990000,
                'thumb'       => 'products/s24-ultra.jpg',
                'description' => 'Quyền năng Galaxy AI, bút S-Pen tích hợp, khung viền titan',
                'qty'         => 40,
                'featured'    => 1,
            ],
            [
                'name'        => 'Samsung Galaxy Z Fold6 256GB',
                'slug'        => 'samsung-galaxy-z-fold6-256gb',
                'category_id' => $catSamsung->id,
                'brand_id'    => $brandSamsung->id,
                'price'       => 43990000,
                'sale_price'  => 40990000,
                'thumb'       => 'products/z-fold6.jpg',
                'description' => 'Màn hình gập đỉnh cao, thiết kế mỏng nhẹ hơn bao giờ hết',
                'qty'         => 20,
                'featured'    => 1,
            ],
            [
                'name'        => 'Xiaomi 14 Ultra 512GB',
                'slug'        => 'xiaomi-14-ultra-512gb',
                'category_id' => $catPhone->id,
                'brand_id'    => $brandXiaomi->id,
                'price'       => 29990000,
                'sale_price'  => 27490000,
                'thumb'       => 'products/xiaomi-14-ultra.jpg',
                'description' => 'Ống kính Leica cao cấp, cảm biến 1 inch siêu sáng',
                'qty'         => 25,
                'featured'    => 1,
            ],
            [
                'name'        => 'MacBook Pro 14 M3 Pro 18GB/512GB',
                'slug'        => 'macbook-pro-14-m3-pro',
                'category_id' => $catMacbook->id,
                'brand_id'    => $brandApple->id,
                'price'       => 49990000,
                'sale_price'  => 47490000,
                'thumb'       => 'products/macbook-pro-m3.jpg',
                'description' => 'Màu Space Black ấn tượng, hiệu năng đồ họa cực mạnh',
                'qty'         => 15,
                'featured'    => 1,
            ],
            [
                'name'        => 'MacBook Air 13 M3 8GB/256GB',
                'slug'        => 'macbook-air-13-m3',
                'category_id' => $catMacbook->id,
                'brand_id'    => $brandApple->id,
                'price'       => 27990000,
                'sale_price'  => 25490000,
                'thumb'       => 'products/macbook-air-m3.jpg',
                'description' => 'Mỏng nhẹ di động, thời lượng pin lên đến 18 tiếng',
                'qty'         => 35,
                'featured'    => 1,
            ],
            [
                'name'        => 'Asus ROG Zephyrus G16 OLED',
                'slug'        => 'asus-rog-zephyrus-g16-oled',
                'category_id' => $catGaming->id,
                'brand_id'    => $brandAsus->id,
                'price'       => 62990000,
                'sale_price'  => 59990000,
                'thumb'       => 'products/rog-g16.jpg',
                'description' => 'Màn hình OLED 240Hz, RTX 4080, thân máy nhôm nguyên khối',
                'qty'         => 10,
                'featured'    => 0,
            ],
            [
                'name'        => 'Asus TUF Gaming F15',
                'slug'        => 'asus-tuf-gaming-f15',
                'category_id' => $catGaming->id,
                'brand_id'    => $brandAsus->id,
                'price'       => 21990000,
                'sale_price'  => 19490000,
                'thumb'       => 'products/tuf-f15.jpg',
                'description' => 'Chuẩn độ bền quân đội, card đồ họa RTX 3050 chiến mượt mọi game',
                'qty'         => 30,
                'featured'    => 0,
            ],
            [
                'name'        => 'Tai nghe AirPods Pro 2 USB-C',
                'slug'        => 'airpods-pro-2-usb-c',
                'category_id' => $catHeadphone->id,
                'brand_id'    => $brandApple->id,
                'price'       => 5990000,
                'sale_price'  => 5390000,
                'thumb'       => 'products/airpods-pro-2.jpg',
                'description' => 'Chống ồn chủ động gấp 2 lần, cổng sạc Type-C chuẩn mới',
                'qty'         => 60,
                'featured'    => 1,
            ],
            [
                'name'        => 'Tai nghe Sony WH-1000XM5',
                'slug'        => 'tai-nghe-sony-wh-1000xm5',
                'category_id' => $catHeadphone->id,
                'brand_id'    => $brandSony->id,
                'price'       => 8490000,
                'sale_price'  => 6990000,
                'thumb'       => 'products/sony-xm5.jpg',
                'description' => 'Đỉnh cao chống ồn thị trường, âm thanh Hi-Res chân thực',
                'qty'         => 25,
                'featured'    => 1,
            ],
            // Sản phẩm thứ 13 trở đi để test sang trang 2 phân trang (?page=2)
            [
                'name'        => 'Củ sạc nhanh Anker GaNPrime 67W',
                'slug'        => 'cu-sac-nhanh-anker-ganprime-67w',
                'category_id' => $catCharger->id,
                'brand_id'    => $brandAnker->id,
                'price'       => 1200000,
                'sale_price'  => 890000,
                'thumb'       => 'products/anker-67w.jpg',
                'description' => 'Công nghệ GaN III siêu nhỏ gọn, sạc cùng lúc 3 thiết bị',
                'qty'         => 80,
                'featured'    => 0,
            ],
            [
                'name'        => 'Cáp sạc Anker PowerLine III USB-C sang C 100W',
                'slug'        => 'cap-sac-anker-powerline-iii-100w',
                'category_id' => $catCharger->id,
                'brand_id'    => $brandAnker->id,
                'price'       => 350000,
                'sale_price'  => 280000,
                'thumb'       => 'products/anker-cable-100w.jpg',
                'description' => 'Độ bền 25.000 lần uốn cong, hỗ trợ sạc nhanh laptop và điện thoại',
                'qty'         => 120,
                'featured'    => 0,
            ],
            [
                'name'        => 'Ốp lưng Apple Silicone MagSafe iPhone 16 Pro',
                'slug'        => 'op-lung-apple-silicone-magsafe-iphone-16-pro',
                'category_id' => $catCase->id,
                'brand_id'    => $brandApple->id,
                'price'       => 1490000,
                'sale_price'  => 1290000,
                'thumb'       => 'products/case-iphone-16.jpg',
                'description' => 'Chất liệu silicone mềm mượt, hỗ trợ nam châm MagSafe hít chặt',
                'qty'         => 70,
                'featured'    => 0,
            ],
            [
                'name'        => 'Loa Bluetooth Sony SRS-XB100 Extra Bass',
                'slug'        => 'loa-bluetooth-sony-srs-xb100',
                'category_id' => $catAccessory->id,
                'brand_id'    => $brandSony->id,
                'price'       => 1390000,
                'sale_price'  => 1190000,
                'thumb'       => 'products/sony-xb100.jpg',
                'description' => 'Chống nước IP67, quai treo tiện lợi, âm trầm bùng nổ',
                'qty'         => 45,
                'featured'    => 0,
            ],
            [
                'name'        => 'Pin dự phòng Anker Nano 30W 10000mAh',
                'slug'        => 'pin-du-phong-anker-nano-30w-10000mah',
                'category_id' => $catCharger->id,
                'brand_id'    => $brandAnker->id,
                'price'       => 990000,
                'sale_price'  => 790000,
                'thumb'       => 'products/anker-nano-bank.jpg',
                'description' => 'Tích hợp sẵn cáp Type-C tiện dụng, màn hình báo % pin thông minh',
                'qty'         => 90,
                'featured'    => 0,
            ],
            [
                'name'        => 'Chuột không dây Xiaomi Silent Wireless Mouse',
                'slug'        => 'chuot-khong-day-xiaomi-silent',
                'category_id' => $catAccessory->id,
                'brand_id'    => $brandXiaomi->id,
                'price'       => 350000,
                'sale_price'  => 250000,
                'thumb'       => 'products/xiaomi-mouse.jpg',
                'description' => 'Click chuột êm không gây ồn, kết nối Bluetooth kép',
                'qty'         => 100,
                'featured'    => 0,
            ],
        ];

        foreach ($productsData as $item) {
            Product::create(array_merge($item, [
                'content' => 'Nội dung chi tiết đánh giá sản phẩm ' . $item['name'] . '. Cam kết hàng chính hãng 100%, bảo hành 12 tháng tại các trung tâm ủy quyền toàn quốc.',
                'status'  => 1,
            ]));
        }

        // Sản phẩm ẩn để test lọc status = 1 (Product::active())
        Product::create([
            'name'        => 'Sản phẩm ngừng kinh doanh',
            'slug'        => 'san-pham-ngung-kinh-doanh',
            'category_id' => $catPhone->id,
            'brand_id'    => $brandApple->id,
            'price'       => 9990000,
            'sale_price'  => null,
            'thumb'       => 'products/hidden.jpg',
            'description' => 'Sản phẩm ẩn để kiểm thử scopeActive()',
            'content'     => 'Sản phẩm không còn mở bán.',
            'qty'         => 0,
            'featured'    => 1,
            'status'      => 0,
        ]);
    }
}
