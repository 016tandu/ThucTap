# Kế hoạch hoàn thiện BombArena Online

## Mục tiêu phát hành

Hai người chơi mới trên hai mạng Internet khác nhau có thể tự vào cùng phòng, chơi hết trận, hiểu kết quả và bắt đầu trận mới. PvP là lát cắt đầu tiên để kiểm chứng điều khiển, chiến thuật đặt bom và độ ổn định mạng. PvE dùng ba wave đầu và một boss làm lát cắt cân bằng trước khi rà đủ 20 wave và 5 boss hiện có.

Kế hoạch giả định phiên bản đầu ưu tiên trình duyệt desktop và bàn phím. Các ngưỡng dưới đây là mục tiêu nghiệm thu ban đầu. Ghi số đo thực tế, thiết bị và điều kiện mạng khi kiểm thử, rồi điều chỉnh ngưỡng hoặc thông số dựa trên kết quả.

## Chốt bản demo online

Phạm vi ưu tiên là một trận PvP trên trình duyệt desktop. Hai người dùng hai mạng khác nhau phải vào cùng phòng, nhận cùng kết quả và bắt đầu được trận thứ hai. Có kịch bản PvE ngắn để xác nhận khởi tạo đợt và vào cửa hàng nếu PvE được trình diễn.

- [x] Chốt bản PvP cục bộ trên nhánh week-5. Có đồng hồ 180 giây, hòa khi hết giờ, chơi lại trong cùng phòng và bản đồ đối xứng hai trục.
- [x] Tách vòng vẽ Canvas, nội suy người chơi từ xa, thêm vòng báo bom và giữ ảnh nổ trong 500 ms.
- [x] Build shared, client và server thành công. Kiểm thử tự động 103 đạt, 0 lỗi. Hai client cục bộ đã chơi hết trận, về cùng phòng và bắt đầu trận thứ hai.
- [x] Chuẩn bị proxy cùng địa chỉ cho Socket.IO. Client build đạt và hai client cục bộ đã chạy qua proxy Vite bằng WebSocket và polling, nhận cùng người thắng, chơi lại và phát hiện rời phòng.
- [x] Build hai container Docker và chạy qua Nginx tại localhost:4387. Hai client nhận cùng kết quả, chơi lại, xử lý rời phòng. PvE khởi tạo đợt 1.
- [x] Mở bản HTTPS tạm qua Cloudflare Quick Tunnel. Hai client kiểm thử qua URL công khai, một dùng WebSocket và một dùng polling, đã vào cùng phòng, nhận cùng kết quả và chơi lại.
- [ ] Nghiệm thu PvP trên hai mạng Internet. Chạy vào phòng, đặt bom, kết thúc và chơi lại. Thử một lần ngắt mạng để kiểm tra trạng thái giao diện và cách trở lại sảnh. Hoàn thiện nối lại đúng trận nếu cần cho phạm vi nghiệm thu.
- [x] Thử PvE qua Socket.IO trên bản Docker HTTPS. Đã dùng input thật để đặt bom, dọn đợt 1, mua hồi máu và sang đợt 2 với số dư đúng.
- [ ] Thử lại cùng luồng qua giao diện trình duyệt để nghiệm thu nút mua và hiển thị kết quả. Ghi URL, phiên bản và kết quả kiểm thử khi chốt báo cáo.

Dự trù 2–4 ngày làm việc cho bản demo nếu sẵn môi trường triển khai và người thử trên mạng thứ hai. Dự trù 5–8 ngày làm việc tổng cộng nếu cần thêm nối lại đúng trận, kiểm thử mạng xấu và một vòng cân PvE. Chốt ngày phát hành sau khi xác nhận được môi trường. Tài khoản, bảng xếp hạng, cân đủ 20 đợt và kiểm thử tải lớn xếp sau bản demo.

## Hiện trạng và thứ tự triển khai

- **Đã thấy trong mã nguồn** — NestJS và Socket.IO quản lý phòng trong bộ nhớ, server chạy 20 tick/giây, client gửi input và Canvas vẽ qua requestAnimationFrame và nội suy người chơi từ xa giữa hai snapshot. Có PvP, bot với ba mức, PvE, boss, biome và shop.
- **Cần xác nhận bằng thực nghiệm** — build và test sạch, độ mượt trên trình duyệt, độ khó thực tế, chơi qua Internet, reconnect và chơi lại.
- **Khoảng cách đã thấy qua mã** — chưa đo mức cải thiện độ mượt và chưa kiểm thử chơi qua Internet, mất kết nối hiện dẫn tới loại người chơi khỏi phòng, số xu PvE phụ thuộc vào việc nhặt xu rơi, tài liệu và checklist cũ có mục lệch với triển khai.
- **Thứ tự phụ thuộc** — M0 đo mốc gốc → M1 hoàn thiện luật trận và điều khiển → M2 chốt lát cắt chiến thuật. M3 làm trên vòng đời trận ổn định từ M1 và có thể chạy song song với M2. M4 thiết kế sớm, nghiệm thu sau M2 và M3. M5 cân PvE trên điều khiển và giao diện đã ổn định. M6 xác nhận trước khi phát hành.
- **P0** là điều kiện cho bản chơi online đầu tiên. **P1** là chất lượng bản phát hành dự kiến. **P2** là việc mở rộng theo dữ liệu chơi thử.

## M0 — Mốc gốc và cách đo · P0

- [ ] **M0.1 Chạy từ checkout sạch.** Build shared, server, client và landing theo CI. Chạy script kiểm thử hiện có. Ghi lệnh, phiên bản công cụ, lỗi và kết quả vào ghi chú của PR liên quan.
- [ ] **M0.2 Ghi mốc hành trình hiện tại.** Mở hai client riêng, tạo/vào phòng, ready, chơi PvP đến khi có kết quả. Thử thêm một lượt PvE đến shop. Quay ngắn các lỗi có thể lặp lại và phân theo mất tiến trình, sai luật, khó điều khiển hoặc khó hiểu.
- [ ] **M0.3 Thêm số đo phục vụ phát triển.** Ghi RTT, khoảng cách giữa snapshot, thời gian xử lý tick và frame time. Dùng mã tuần tự input khi cần đối chiếu thời điểm gửi với snapshot xác nhận. Ghi thời điểm nhấn phím và khung đầu tiên có phản hồi quan sát được. Đưa số đo vào log phát triển hoặc lớp hiển thị gỡ lỗi có thể bật tắt.
- [ ] **Nghiệm thu M0.** Có một kết quả build/test có thể tái lập, hai bản ghi trận và số đo gốc trên ít nhất một cấu hình desktop được ghi rõ.

## M1 — Luật trận, điều khiển và độ mượt · P0

- [x] **M1.1 Chốt vòng đời PvP.** Server phát kết quả khi còn một người, không còn ai sống hoặc hết 180 giây. Hết giờ trả kết quả hòa. Hai client đã về cùng phòng và bắt đầu trận thứ hai ở môi trường cục bộ.
- [ ] **M1.2 Kiểm tra input và va chạm.** Rà giữ phím, đổi hướng, hai phím cùng lúc, blur, quay lại tab và đặt bom khi giữ Space. Xác định ô đặt bom khi đang bước qua ranh giới. Cho phép rời ô bom vừa đặt theo luật đã chốt và kiểm tra việc quay lại ô. Server áp dụng giới hạn số bom, cooldown và va chạm.
- [ ] **M1.3 Làm rõ sát thương.** Kiểm tra tường cứng, thùng gỗ, mép bản đồ, các vụ nổ cùng tick và khiên. Chốt luật nổ dây chuyền sau khi thử trên bản đồ mẫu. Tách thời gian hiệu ứng hiển thị khỏi thời điểm áp sát thương để kéo dài tín hiệu hình ảnh mà vẫn giữ số lần trúng đúng luật.
- [x] **M1.4 Tách vòng vẽ và nội suy từ xa.** Canvas dùng `requestAnimationFrame`, giữ hai snapshot liên tiếp và nội suy bước ngắn của người chơi từ xa. Các phép đo hiệu năng và thử nghiệm dự đoán vị trí cục bộ thuộc M1.5.
- [ ] **M1.5 Chốt hiệu năng bản desktop đầu.** Dọn vòng vẽ và listener khi rời trận. Giảm vẽ lại lớp bản đồ tĩnh khi đo thấy chi phí đáng kể. Ghi frame time ở cảnh nhiều bom, hiệu ứng và nhân vật.
- [ ] **Nghiệm thu M1.** Các ca giữ/thả phím, mất focus, va chạm, nổ đồng thời, hết giờ và chơi lại cho kết quả đã đặc tả. Trên cấu hình desktop tham chiếu, mục tiêu frame time p95 ≤ 20 ms và phản hồi hình ảnh cục bộ p95 ≤ 50 ms khi tab active. Ghi riêng thời gian server xác nhận thao tác.

## M2 — PvP có chiều sâu và bot có cá tính · P0/P1

- [ ] **M2.1 Thiết kế một bản đồ đối kháng chuẩn.** Đã có sinh ngẫu nhiên đối xứng hai trục và ca kiểm tra ô xuất phát. Còn cần chốt bản đồ mẫu có thể tái lập, spawn cân xứng, có hai đường thoát hữu dụng từ vùng xuất phát, điểm tranh chấp ở giữa và thùng gỗ mở đường. Cho từng cặp chơi đổi bên để dò bất lợi theo vị trí spawn.
- [ ] **M2.2 Hiệu chỉnh bộ thông số.** Lập bảng tốc độ, thời gian nổ, tầm nổ, lượng bom và phân bố power-up. Thử từng nhóm thay đổi tương đối độc lập. Ghi số lần tự nổ, thời gian tới lần chạm trán đầu, thời lượng trận và tình huống ép góc có đường phản công.
- [ ] **M2.3 Thiết kế hành vi bot theo kỹ năng.** Easy đi tìm thùng và rút lui có độ trễ dễ đọc. Normal chọn mục tiêu và né vùng nổ bằng BFS. Hard thử chặn lối thoát, đặt bom theo vị trí đối thủ và giữ đường lui. Dùng luật di chuyển, tầm nhìn và chỉ số công khai của trận làm đầu vào. Kiểm tra từng mức trên cùng bộ bản đồ và tình huống.
- [ ] **M2.4 Tạo lý do chơi lại.** Đã có chơi lại giữ nhóm. Còn cần phản hồi theo tình huống vừa xảy ra, rematch giữ nhóm, đổi vị trí spawn khi phù hợp. Quan sát người chơi có thử chiến thuật thứ hai sau trận đầu hay không.
- [ ] **Nghiệm thu M2.** Ít nhất 12 trận đổi bên qua tối thiểu 4 người, gồm người mới và người đã chơi. Có ghi nhận ví dụ tái lập của tối thiểu ba chiến thuật như ép góc, phá thùng mở đường và tranh vật phẩm. Ít nhất 3/4 người thử chủ động chọn chơi thêm một trận. Dùng cỡ mẫu này để quyết định vòng chỉnh tiếp theo.

## M3 — Multiplayer qua Internet và vòng đời phiên · P0

- [ ] **M3.1 Triển khai thử.** Đưa client và server lên môi trường thử qua HTTPS, xác nhận địa chỉ Socket.IO dùng được từ máy ngoài mạng phát triển. Kiểm tra nâng cấp kết nối qua proxy, origin cho phép và lỗi khi server chưa sẵn sàng. Ghi cấu hình để tái triển khai.
- [ ] **M3.2 Hoàn thiện vào và rời phòng.** Chọn luồng mã hoặc link phòng, xử lý phòng đầy, mã sai, phòng đang chơi, vào lặp, rời chủ động và chuyển chủ khi host rời. Server kiểm tra thành viên, vai trò, trạng thái phòng, dữ liệu và tần suất yêu cầu tại các điểm vào.
- [ ] **M3.3 Nối lại phiên.** Đã triển khai khôi phục ngắt kết nối ngắn bằng Socket.IO và giữ chỗ khoảng 12 giây trên cùng tiến trình. Chưa hỗ trợ tải lại trang hoặc khôi phục khi server khởi động lại. Thiết kế thêm nếu bản nghiệm thu cần khôi phục những trường hợp đó.
- [ ] **M3.3b Phiên bền vững nếu mở rộng.** Cấp định danh phiên nối lại gắn với phòng. Thử cửa sổ giữ chỗ 30 giây, đặt lại hướng di chuyển khi ngắt kết nối, đồng bộ snapshot đầy đủ khi trở lại và dọn chỗ khi hết hạn. Quy định rõ cách xử lý khi hai tab dùng cùng phiên và khi phòng đã kết thúc.
- [ ] **M3.4 Xử lý thao tác chồng nhau.** Kiểm tra hai người sẵn sàng hoặc bắt đầu gần đồng thời, phòng vừa đầy, refresh trong shop và rematch khi một người rời. Bảo đảm mỗi trận chỉ có một vòng tick và timer được dọn đúng vòng đời.
- [ ] **M3.5 Đo chất lượng mạng và khả năng tải.** Thử mạng ổn định, RTT xấp xỉ 100 ms, rồi RTT 200 ms có jitter và mất kết nối ngắn. Ghi độ trễ đặt bom, sai khác kết quả giữa client, tỷ lệ nối lại và p95 xử lý tick. Đo 10 phòng × 4 client làm mốc tải thử, ghi cấu hình máy và mức tải thực tế. Mục tiêu p95 xử lý tick dưới 25 ms để có dư địa trong chu kỳ 50 ms.
- [ ] **Nghiệm thu M3.** Hai máy trên hai mạng độc lập hoàn thành 10 trận qua môi trường thử, thống nhất kết quả và chơi lại được. Thử refresh, ngắt kết nối ngắn và hết hạn giữ chỗ. Với RTT khoảng 100 ms, mục tiêu xác nhận thao tác p95 ≤ 250 ms. Mạng xấu có trạng thái kết nối rõ và hội tụ về cùng kết quả khi kết nối trở lại.

## M4 — UI/UX phục vụ trận đấu · P0/P1

- [ ] **M4.1 Thiết kế hành trình và trạng thái.** Làm mẫu cho vào game, sảnh/phòng, trận, kết quả và rematch. Mỗi màn có một hành động chính và trạng thái tải, trống, lỗi hoặc mất kết nối tương ứng. Hiển thị bên cạnh nút bắt đầu lý do người chơi còn phải chờ.
- [ ] **M4.2 Thiết kế khả năng đọc trận.** Phân biệt nhân vật mình và đối thủ bằng cả hình dạng lẫn màu. Thiết kế nhịp cảnh báo bom, vùng nổ, dấu báo boss và tín hiệu sát thương có thể nhận ra ở kích thước nhỏ. Cảnh báo boss phải truyền được vị trí và thời điểm cần né. Cho chỉnh âm lượng và giảm chuyển động.
- [ ] **M4.3 Làm HUD và màn kết quả.** Đã thêm đồng hồ và lý do hòa do hết giờ. HUD ưu tiên thông tin cần quyết định ngay. PvP hiển thị thời lượng và người còn sống. PvE hiển thị wave, máu, xu, cảnh báo boss và shop. Kết quả hiển thị thắng/thua/hòa, nguyên nhân tử vong khi có dữ liệu và nút chơi lại. Shop cho thấy giá, số dư và thay đổi chỉ số trước khi mua.
- [ ] **M4.4 Hoàn thiện hình ảnh và khả năng tiếp cận.** Chuẩn hóa chữ, màu, khoảng cách, nút, focus và hiệu ứng. Kiểm tra 1280×720, 1920×1080, zoom 125%, điều hướng bàn phím và độ tương phản. Kiểm tra khung nhìn hẹp để thông báo yêu cầu điều khiển rõ ràng và tránh che thông tin thiết yếu.
- [ ] **Nghiệm thu M4.** Tối thiểu 5 người mới thử không có hướng dẫn miệng. Mục tiêu 4/5 người vào đúng phòng và sẵn sàng trong 90 giây, nhận diện nhân vật mình và bom sắp nổ trong trận, rồi tìm được nút chơi lại. Ghi bước vấp và sửa các vướng mắc lặp lại trước vòng thử tiếp theo.

## M5 — Cân bằng PvE và co-op · P1

- [ ] **M5.1 Cân ba wave đầu và một boss mẫu.** Wave 1 dạy đặt bom và rút lui. Wave 2 đòi hỏi dùng địa hình hoặc chọn vị trí đặt bom để kiểm soát đường đi. Wave 3 kết hợp mối đe dọa. Dùng Forest King làm boss mẫu, thử riêng khả năng đọc tín hiệu trước chiêu và khoảng trống phản công sau chiêu.
- [ ] **M5.2 Chốt kinh tế và shop.** Chọn quy tắc xu cá nhân hoặc chia theo đội, xử lý xu dưới địa hình khó tiếp cận và khi đổi wave. So sánh xu nhặt với thưởng theo wave để nhóm có lựa chọn nâng cấp ngay ở shop đầu. Cân giá và lợi ích theo chiến thuật sống sót, di chuyển và đặt bom. Xác minh server trừ đúng tiền khi bấm mua liên tục.
- [ ] **M5.3 Cân theo quy mô đội.** Thử solo, duo và đội bốn. Điều chỉnh số địch, áp lực spawn và phần thưởng theo số người. Chốt cơ chế cho người chết giữa wave và cách quay lại để đồng đội còn lý do tiếp tục chiến đấu.
- [ ] **M5.4 Rà chuyển wave và độ khó về sau.** Kiểm tra vị trí spawn hợp lệ khi đổi biome, vật phẩm và hiệu ứng tồn đọng, bom đang đếm ngược, giữ chỉ số nâng cấp và không kẹt pha shop. Sau khi lát cắt ổn định, lập bảng mục tiêu từng wave, kỹ năng được dạy, khả năng phản công, mức thưởng và dấu hiệu quá khó hoặc quá dễ. Chạy đủ 20 wave và 5 boss trên ít nhất một cấu hình đội.
- [ ] **Nghiệm thu M5.** Có ít nhất một lượt solo, duo và đội bốn hoàn thành lát cắt; người thử giải thích được cách tránh kỹ năng boss sau khi chơi. Shop đầu có tối thiểu hai lựa chọn có ý nghĩa đối với phần lớn lượt thử. Ghi thời lượng wave, tỷ lệ chết, tiền và món được mua để tinh chỉnh giá và độ khó.

## M6 — Kiểm thử phát hành và báo cáo · P0/P1

- [ ] **M6.1 Bổ sung kiểm thử hồi quy theo rủi ro.** Ưu tiên luật nổ và hết giờ, vòng đời phòng, reconnect, rematch, giao dịch shop và chuyển wave. Dùng bản đồ hoặc seed cố định trong các ca cần tái lập. Tự động hóa một luồng PvP hai client và một luồng PvE đến shop. Giữ kịch bản chơi qua Internet trong danh sách nghiệm thu bản dựng.
- [ ] **M6.2 Hoàn thiện vận hành bản demo.** Xác minh build, CI, môi trường thử, cấu hình URL, cách xem log và cách quay lại bản dựng trước. Ghi rõ vòng đời dữ liệu phòng khi server khởi động lại. chạy thử toàn bộ hành trình trên Chrome và Edge.
- [ ] **M6.3 Đồng bộ tài liệu.** Cập nhật README, GDD, ARCHITECTURE và PROGRESS theo những gì đã triển khai, gồm luật trận, tiến trình PvE, cách cấu hình online và giới hạn đã xác minh. Đính kèm kết quả chơi thử và số đo trước/sau cho báo cáo thực tập.
- [ ] **Nghiệm thu phát hành.** Mọi mốc P0 đạt trên cùng bản dựng. Có link thử, hướng dẫn vào phòng, kết quả build/test và bằng chứng chơi qua hai mạng. Các mục P1 còn mở có trạng thái và ảnh hưởng được ghi rõ. Lỗi mất điều khiển, kẹt trận, sai kết quả giữa client hoặc trừ xu sai cần được xử lý trước khi phát hành.

## P2 — Mở rộng theo kết quả chơi thử

- [ ] Quyết định hỗ trợ cảm ứng, gamepad và remap phím theo thiết bị người chơi sử dụng.
- [ ] Cân nhắc tài khoản, lịch sử trận và bảng xếp hạng khi đã chốt định danh và quy tắc tính kết quả.
- [ ] Cân nhắc Redis, lưu trữ dài hạn hoặc mở rộng nhiều server khi dữ liệu tải và nhu cầu lưu phiên cho thấy cần thiết.
- [ ] Mở rộng bản đồ, vật phẩm hoặc chế độ sau khi xác định chiến thuật nào người chơi thực sự dùng và muốn khám phá thêm.

## Nhịp triển khai đề xuất

| Đợt | Trọng tâm | Bằng chứng để chuyển đợt |
| --- | --- | --- |
| 1 | M0, M1.1–M1.3 | Có số đo gốc và hợp đồng luật trận kiểm tra được |
| 2 | M1.4–M1.5, M2.1–M2.2 | Chơi hết một trận mượt, có kết quả và đổi bên thử bản đồ |
| 3 | M2.3–M2.4, M3 | Có phòng chơi qua Internet, reconnect và rematch |
| 4 | M4, kiểm thử M6 cho PvP | Người mới tự vào trận, đọc hiểm họa và chơi lại |
| 5 | M5, hoàn tất M6 | PvE được cân bằng, bản dựng và tài liệu đồng nhất |

Mỗi đợt kết thúc bằng một bản dựng chơi được. Khi đánh dấu hoàn thành, ghi kèm PR hoặc commit, kịch bản nghiệm thu và kết quả đo nếu có. Nếu một mốc trượt, ưu tiên đóng lỗi ảnh hưởng trực tiếp đến vòng chơi trước khi tăng phạm vi.

---

## Phụ lục — Kế hoạch PvE trước đây

Phụ lục giữ các chi tiết nghiệp vụ và checklist ban đầu để đối chiếu. Trạng thái triển khai và tiêu chí nghiệm thu sử dụng kế hoạch M0–M6 ở trên.

### TODO & Kế Hoạch Triển Khai Chi Tiết: BombArena Online (Chế Độ PvE & Đa Bản Đồ)

Tài liệu quy hoạch quy trình làm việc, tối ưu hóa công nghệ, và lộ trình từng bước dành cho trợ lý lập trình AI Antigravity nhằm hiện thực hóa chế độ PvE, Cửa hàng nâng cấp, Đa bản đồ và Chỉ số mở rộng cho dự án BombArena Online.

---

#### ⚠️ LƯU Ý QUAN TRỌNG CHO ANTIGRAVITY
*Các task đánh dấu `[ ]` bên dưới bắt buộc phải được hiện thực HOÀN CHỈNH logic xử lý thực tế, KHÔNG ĐƯỢC chỉ tạo code khung (stub code) hoặc bỏ qua.*

---

#### 0. Hạng Mục Khắc Phục Lỗi Tồn Động & Tối Ưu Core Gameplay (Critical Fixes)

Hiện tại game gặp 4 lỗi nghiêm trọng làm suy giảm trải nghiệm chơi:

##### 🛠️ Task 0.1: Sửa lỗi Di chuyển đè phím (Smooth Input Handler)
- **Vấn đề:** Nhân vật chỉ di chuyển từng ô khi nhấp nhả phím, đè giữ phím không di chuyển liên tục.
- **Giải pháp:**
  1. Cập nhật `InputHandler.ts` ở Client dùng `Set<string>` lưu trạng thái các phím đang đè (`keydown` / `keyup`).
  2. Trong Game Loop Client (60 FPS `requestAnimationFrame`), liên tục kiểm tra phím active để phát tín hiệu di chuyển mượt mà tới Server.
  3. Đảm bảo Server duy trì hướng di chuyển cho đến khi nhận tín hiệu nhả phím.

##### 🛠️ Task 0.2: Viết lại Thuật toán AI Bot Thông Minh (Smart Danger-Aware AI)
- **Vấn đề:** AI Bot di chuyển ngẫu nhiên, tự thả bom nhốt mình, tự sát hoặc đứng im.
- **Giải pháp:**
  1. Xây dựng hàm `getDangerMap(gameState)` tính toán toàn bộ các ô thuộc phạm vi vụ nổ chữ thập của các quả bom đang đếm ngược.
  2. **Ưu tiên 1 (Sinh tồn):** Khi Bot đứng ở ô nguy hiểm, kích hoạt ngay BFS tìm đường thoát ra ô an toàn gần nhất (`danger === 0`). Cấm đặt bom khi đang nguy hiểm.
  3. **Ưu tiên 2 (Khử tự sát):** Trước khi quyết định đặt bom, chạy thuật toán kiểm tra: *Nếu đặt bom ở đây, Bot có ít nhất 1 đường thoát ra ô an toàn không?* Nếu không có, HỦY lệnh đặt bom.
  4. **Ưu tiên 3 (Tấn công):** Tìm đường tiếp cận quái/thùng gỗ/người chơi gần nhất khi đã ở vị trí an toàn.

##### 🛠️ Task 0.3: Tích hợp Hệ thống Tiền Vàng (Coins) & Đồng bộ Shop Phase
- **Vấn đề:** Qua Wave 1 không nhận được Coins, không mua được đồ trong Cửa hàng.
- **Giải pháp:**
  1. Khi diệt quái Minion: Cộng ngay `+10 Coins` cho player. Khi phá thùng gỗ: Tỉ lệ 50% rớt `+5 Coins`.
  2. Khi Wave kết thúc và chuyển trạng thái `SHOP_PHASE`: Server broadcast event `pve:shop-phase` kèm object `playerStats` (chứa `coins` chuẩn xác) về Client.
  3. Kết nối state `coins` thực tế này vào `ShopModal.tsx` để cập nhật UI và xử lý giao dịch mua đồ.

##### 🛠️ Task 0.4: Kết nối Tilemap Graphics Engine & UI vào Game Engine
- **Vấn đề:** Đồ họa vẫn là Neon Grid cũ, Shop UI chưa hiển thị đè lên màn hình chơi.
- **Giải pháp:**
  1. Tích hợp `TilemapManager.ts` vào `GameCanvas.tsx` để render Sprite Sheets 2D theo Biome ('VILLAGE' | 'DESERT' | 'ICE') thay cho Neon Grid.
  2. Tích hợp `ShopModal.tsx` và `BossHPBar.tsx` vào `App.tsx` React Virtual DOM để hiển thị Modal đếm ngược 20s khi `gameState.phase === 'SHOP_PHASE'`.

---

#### 1. Môi Trường Công Nghệ Được Phép & Tối Ưu Quy Trình

Dự án duy trì cấu trúc Monorepo TypeScript hiện đại. Mọi thành phần mới thuộc chế độ PvE và Đa bản đồ phải tuân thủ nghiêm ngặt khung công nghệ hiện hữu trong bộ tài liệu dự án (`README.md`, `ARCHITECTURE.md`, `CONVENTIONS.md`):

| Tầng hệ thống | Công nghệ chuẩn mực được phép | Quy tắc hiện thực & Vai trò |
| :--- | :--- | :--- |
| **Client Game Engine** | **Vite**, **TypeScript**, **HTML5 Canvas (60 FPS)** | Render bản đồ dạng Tilemap/Sprite Sheets thay cho Neon Grid; tính toán mượt mà hiệu ứng địa hình (trượt băng, cát lầy, bụi cây). |
| **Client UI & HUD** | **Virtual DOM (React / Preact)** | Dựng giao diện Cửa hàng (Shop Modal), thanh máu Boss, bảng nâng cấp chỉ số. Tận dụng cơ chế Reconciliation để không làm đứng khung hình render Game Loop. |
| **Real-time Backend** | **NestJS**, **Socket.io / WebSockets** | Máy chủ giữ quyền quyết định (Server-Authoritative Game Loop 20Hz - 33Hz). Tính toán va chạm, AI Boss, Wave Manager, xác thực giao dịch Cửa hàng. |
| **Shared Package** | **`@bombarena/shared` (TypeScript ESM)** | Nơi duy nhất khai báo Socket Events, Types/Interfaces (`PlayerStats`, `BossState`, `ShopItem`) dùng chung cho Client và Server. |
| **Audio Engine** | **Web Audio API (AudioContext)** | Tổng hợp âm thanh retro 8-bit theo thời gian thực (Zero Asset Overhead) cho hiệu ứng mua đồ, tuyệt chiêu Boss, nhặt vàng. |
| **Database & Cache** | **PostgreSQL / SQLite**, **Redis** | Lưu trữ thông tin tài khoản, lịch sử đấu PvE, bảng xếp hạng điểm Wave cao nhất. |
| **Tooling & DevOps** | **pnpm Workspaces**, **Docker**, **Prettier**, **ESLint** | Quản lý gói phụ thuộc, container hóa ứng dụng, kiểm soát định dạng code. |

---

#### 2. Quy Chuẩn Làm Việc Với Trợ Lý AI Antigravity

##### 2.1 Quy Tắc Phân Nhánh & Commit (Git Workflow)
- **Chiến lược nhánh (Trunk-based / Feature Branching):**
  - `fix/input-and-bot-ai`: Khắc phục lỗi di chuyển đè phím & AI Bot né bom.
  - `feat/pve-shared-protocol`: Cập nhật Types và Socket Events tại `@bombarena/shared`.
  - `feat/biome-tilemap-engine`: Nâng cấp Canvas Tilemap Renderer trên Client.
  - `feat/pve-wave-engine`: Xây dựng Wave Manager & AI Boss trên Server NestJS.
  - `feat/pve-shop-ui`: Giao diện Cửa hàng đếm ngược bằng React Virtual DOM.
- **Quy tắc Commit (Conventional Commits):**
  - `fix(client): implement smooth key holding input loop`
  - `fix(server): implement danger map and bfs pathfinding for smart ai bot`
  - `feat(shared): define pve socket events and player stat interfaces`
  - `feat(client): integrate tilemap renderer for desert and ice biomes`
  - `feat(server): build wave manager and boss state machine`

---

#### 3. Master TODO Checklist (Danh Sách Tác Vụ Thực Thi)

##### 🚨 Giai Đoạn 0: Sửa Lỗi Khẩn Cấp & Core Gameplay (CẦN LÀM NGAY)
- [x] **Task 0.1:** Viết lại `InputHandler.ts` ở Client dùng `Set<string>` bắt sự kiện đè phím di chuyển mượt mà.
- [x] **Task 0.2:** Viết lại `BotEntity` / `AiBotService` sử dụng Danger Zone Map & BFS né bom, hủy lệnh đặt bom tự sát.
- [ ] **Task 0.3:** Tích hợp logic cộng Coins khi diệt quái/thùng gỗ và broadcast `pve:shop-phase` về `ShopModal.tsx`.
- [ ] **Task 0.4:** Cắm `TilemapManager.ts` vào `GameCanvas.tsx` và cắm `ShopModal.tsx` / `BossHPBar.tsx` vào `App.tsx`.

##### 📌 Giai Đoạn 1: Shared Protocol & Tilemaps Renderer
- [ ] **Task 1.1:** Cập nhật `@bombarena/shared` bổ sung DTOs, Type Definitions (`PlayerStats`, `BossEntity`) và WS Events cho PvE.
- [ ] **Task 1.2:** Tải / Tích hợp bộ Sprite Sheets 2D Top-Down cho 3 môi trường Làng mạc, Sa mạc, Băng giá vào `apps/client/public/assets/`.
- [ ] **Task 1.3:** Hoàn thiện `TilemapManager.ts` trên Client Canvas 60 FPS, thay thế Neon Grid cũ.
- [ ] **Task 1.4:** Tích hợp logic xử lý địa hình (Cát lầy giảm tốc, Mặt băng trượt, Bụi cây ẩn nấp) trên cả Server và Client.

##### 📌 Giai Đoạn 2: Hệ Thống Chỉ Số & Cửa Hàng Inter-Wave
- [ ] **Task 2.1:** Bổ sung các chỉ số `currentHp`, `maxHp`, `defense`, `coins`, `cdr` vào `PlayerEntity` trên NestJS Server.
- [ ] **Task 2.2:** Xây dựng WebSocket Handler `pve:buy-item` trên Server để kiểm tra số dư xu và cập nhật chỉ số nhân vật.
- [ ] **Task 2.3:** Xây dựng Component `ShopModal.tsx` bằng React Virtual DOM hiển thị đếm ngược 20s và danh mục nâng cấp.
- [ ] **Task 2.4:** Thêm hiệu ứng âm thanh 8-bit Web Audio API khi mua đồ thành công hoặc mua thất bại.

##### 📌 Giai Đoạn 3: Wave Engine & AI Quái Thường (Minions)
- [ ] **Task 3.1:** Hoàn thiện `PvEWaveService` quản lý 20 Waves và đợt chuyển giao giữa các Wave.
- [ ] **Task 3.2:** Lập trình AI cho Quái thường (Cận chiến, Bắn xa, Quái tự sát).
- [ ] **Task 3.3:** Viết cơ chế rớt Xu / Item khi tiêu diệt quái hoặc phá hủy thùng gỗ.

##### 📌 Giai Đoạn 4: 5 Boss Phân Cấp & Kỹ Năng Độc Đáo
- [ ] **Task 4.1:** Hiện thực Boss 1 - Forest King (Gọi đệ & Giậm đất choáng).
- [ ] **Task 4.2:** Hiện thực Boss 2 - Desert Serpent (Bão cát giảm tầm nhìn & Dash).
- [ ] **Task 4.3:** Hiện thực Boss 3 - Frost Golem (Bắn đạn băng & Đóng băng bom).
- [ ] **Task 4.4:** Hiện thực Boss 4 - Inferno Titan (Phun lửa hình chữ thập 5x5).
- [ ] **Task 4.5:** Hiện thực Boss 5 - Void Overlord (Dịch chuyển tức thời & Bom nguyên tử).

##### 📌 Giai Đoạn 5: HUD PvE, Reconnect & Đóng Gói
- [ ] **Task 5.1:** Thiết kế thanh Máu Boss (Boss HP Bar) hiển thị đầu màn hình và chỉ số người chơi trên HUD.
- [ ] **Task 5.2:** Kiểm thử tính độc lập giữa 2 chế độ PvP Battle Royale và PvE Co-Op.
- [ ] **Task 5.3:** Cập nhật tài liệu dự án `GDD.md`, `ARCHITECTURE.md`, `PROGRESS.md`.
- [ ] **Task 5.4:** Chạy kiểm thử hiệu năng và hoàn thiện bản đóng gói Docker Compose.

---
*Tài liệu được khởi tạo và ghi nhận chính thức vào hệ thống quản lý dự án BombArena Online.*
