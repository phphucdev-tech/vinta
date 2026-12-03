# Triển khai VINTA lên VPS (1 vCPU / 1 GB RAM)

Hướng dẫn cho Oracle Linux 9 (dùng `dnf`). Ubuntu/Debian làm tương tự, chỉ khác lệnh cài gói.

Kiến trúc: một container `app` (Next.js standalone + SQLite) sau Caddy (HTTPS tự động). Toàn bộ dữ liệu nằm trong thư mục `/opt/vinta/data` trên máy chủ: `vinta.db`, `uploads/`, `backups/`.

## 1. Chuẩn bị máy chủ

```sh
sudo dnf -y update
sudo dnf -y install dnf-plugins-core git tar
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
sudo dnf -y install docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"   # đăng xuất rồi đăng nhập lại
```

### Swap 2 GB (bắt buộc với 1 GB RAM)

Build không chạy trên VPS (CI build image), nhưng swap giữ máy không bị OOM khi Next và Docker cùng khởi động.

```sh
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swap.conf
sudo sysctl --system
free -h
```

### Tường lửa

```sh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=443/udp
sudo firewall-cmd --reload
```

Trên Oracle Cloud còn phải mở cổng 80, 443 (TCP) và 443 (UDP) trong Security List của VCN.

## 2. Cài ứng dụng

```sh
sudo mkdir -p /opt/vinta && sudo chown "$USER" /opt/vinta
cd /opt/vinta
# Chỉ cần 4 tệp từ repo: docker-compose.yml, Caddyfile, scripts/backup.sh, .env.example
git clone --depth 1 https://github.com/phphucdev-tech/vinta repo
cp repo/docker-compose.yml repo/Caddyfile .
mkdir -p scripts && cp repo/scripts/backup.sh scripts/ && chmod +x scripts/backup.sh
cp repo/.env.example .env
mkdir -p data && sudo chown -R 1000:1000 data   # container chạy bằng user node (uid 1000)
```

SELinux đang bật (mặc định trên Oracle Linux): gắn nhãn cho thư mục dữ liệu để container ghi được.

```sh
sudo chcon -Rt container_file_t /opt/vinta/data /opt/vinta/Caddyfile
```

### Điền `.env`

| Biến | Giá trị production |
| --- | --- |
| `SITE_URL` | `https://vinta.store` (không có `/` cuối) |
| `SITE_DOMAIN` | `vinta.store` |
| `ACME_EMAIL` | email nhận cảnh báo chứng chỉ |
| `AUTH_SECRET` | `openssl rand -base64 48` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | tài khoản quản trị đầu tiên, đổi mật khẩu ngay sau lần đăng nhập đầu |
| `PAYOS_MODE` | `live` |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | lấy ở my.payos.vn, xem `docs/payos-webhook.md` |
| `SMTP_*`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | máy chủ gửi mail |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | thông báo đơn mới, tiền về |
| `CRON_SECRET` | `openssl rand -hex 24` |
| `GROQ_API_KEY` | trợ lý VinTAI, tạo ở console.groq.com/keys (gói free). Thiếu key thì widget vẫn chạy và chuyển khách sang Zalo |
| `GROQ_MODELS` | không bắt buộc: danh sách model thử lần lượt, mặc định `qwen/qwen3.8-27b,openai/gpt-oss-20b,openai/gpt-oss-120b` (hạn mức free tính riêng từng model) |
| `CF_ACCOUNT_ID`, `CF_API_TOKEN` | không bắt buộc: Cloudflare Workers AI dự phòng khi Groq hết lượt |
| `CLIENT_IP_SOURCE` | `cloudflare` khi chạy sau Cloudflare Tunnel (mặc định), `proxy` khi dùng profile Caddy. Sai giá trị thì giới hạn đăng nhập, form và chat bị vượt qua bằng header giả |

`DATABASE_PATH`, `UPLOAD_DIR` không cần sửa: compose đã đặt đúng đường dẫn trong container.

```sh
chmod 600 .env
```

### Image riêng tư trên GHCR

Nếu package `vinta-web` trên GitHub để private, đăng nhập một lần bằng token có quyền `read:packages`:

```sh
echo "<token>" | docker login ghcr.io -u phphucdev-tech --password-stdin
```

## 2b. Máy đã có Cloudflare Tunnel (cách đang dùng cho vinta.hoangphuc.store)

VM OCI `e1` (Ubuntu 24.04) đã phục vụ các site `*.hoangphuc.store` qua `cloudflared`, nên không cần Caddy và không mở cổng 80/443:

- `docker compose up -d` chỉ chạy `app`, nghe ở `127.0.0.1:${APP_PORT}` (đặt `APP_PORT=3010` trong `.env`).
- Thêm vào `/etc/cloudflared/config.yml`, **trước** dòng `- service: http_status:404`:

  ```yaml
    - hostname: vinta.hoangphuc.store
      service: http://127.0.0.1:3010
  ```

- `sudo cloudflared tunnel ingress validate`, rồi `sudo cloudflared tunnel route dns <tên-tunnel> vinta.hoangphuc.store`, rồi `sudo systemctl restart cloudflared`.
- User `ubuntu` không nằm trong nhóm docker: script và workflow tự dùng `sudo -n docker`.

Caddy chỉ cần khi chạy trên máy không có tunnel: `docker compose --profile caddy up -d`.

## 3. Chạy lần đầu

Trỏ DNS `A` của `vinta.store` và `www.vinta.store` về IP VPS trước, Caddy cần nó để lấy chứng chỉ.

```sh
docker compose pull
docker compose up -d
docker compose exec app node dist-scripts/seed/index.cjs   # dữ liệu mẫu: dịch vụ, bảng giá, FAQ, bài viết
docker compose ps
curl -fsS https://vinta.store/api/health
```

Seed chỉ điền bảng còn trống, chạy lại không ghi đè nội dung đã sửa trong admin.

## 4. Cập nhật phiên bản

Mỗi lần merge vào `main`, CI build và đẩy `ghcr.io/phphucdev-tech/vinta-web:latest` cùng tag `sha-xxxxxxx`.

- Từ GitHub: Actions → Deploy → Run workflow (cần secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, tùy chọn `VPS_PORT`). Workflow sao lưu trước, kéo image, khởi động lại và kiểm tra `/api/health`.
- Bằng tay trên VPS: `./scripts/backup.sh && docker compose pull app && docker compose up -d`.

Quay lại bản cũ: đặt `VINTA_IMAGE=ghcr.io/phphucdev-tech/vinta-web:sha-xxxxxxx` trong `.env` rồi `docker compose up -d`.

## 5. Sao lưu

```sh
crontab -e
15 3 * * * /opt/vinta/scripts/backup.sh >> /opt/vinta/backup.log 2>&1
```

Mỗi đêm tạo `data/backups/vinta-<thời gian>.db` (sao lưu trực tuyến qua SQLite backup API, không cần dừng web) và `uploads-<thời gian>.tar.gz`, giữ 14 ngày. Muốn chép ra ngoài máy, cài `rclone` và đặt `BACKUP_RCLONE_REMOTE` trong crontab.

Khôi phục:

```sh
docker compose stop app
cp data/backups/vinta-YYYY-MM-DD_HH-MM-SS.db data/vinta.db
rm -f data/vinta.db-wal data/vinta.db-shm
tar -xzf data/backups/uploads-YYYY-MM-DD_HH-MM-SS.tar.gz -C data
docker compose start app
```

## 6. Đối soát PayOS

App tự hỏi lại PayOS các giao dịch đang chờ mỗi `RECONCILE_INTERVAL_SECONDS` giây (mặc định 300). Muốn chạy bằng cron ngoài thay vì vòng lặp trong app: đặt `RECONCILE_INTERVAL_SECONDS=0` và

```sh
*/5 * * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://vinta.store/api/cron/reconcile >/dev/null
```

## 7. Theo dõi

- `docker compose logs -f app`: log JSON một dòng mỗi sự kiện (`order.created`, `payment.applied`, `webhook.*`).
- `docker stats`: app giới hạn 512 MB, Caddy 128 MB.
- Admin → Giao dịch PayOS → Nhật ký webhook: mọi lần PayOS gọi về, kể cả chữ ký sai.
