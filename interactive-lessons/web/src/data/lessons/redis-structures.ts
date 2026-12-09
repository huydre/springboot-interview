import timeline from "../timelines/redis-structures.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every command and output below was run against Redis 8.6.2 on a private instance (port 6399); the GET+SET race used 4 concurrent clients.
// Exception: the stream worker-crash and XAUTOCLAIM check ran separately on Redis 7.4.11 (redis:7-alpine, redis-cli).
// The big-key DEL vs UNLINK timing used two 2,000,000-field hashes on a local Redis 8.6.2 with persistence off.
export const redisStructures: Lesson = {
  slug: "redis-structures",
  crumb: "Redis Data Structures",
  videoDir: "/videos/redis-structures",
  videoVersion: "8d78f5f7",
  scenes: timeline as Scene[],
  title: "Redis: chọn đúng cấu trúc dữ liệu",
  subtitle:
    "String, Hash, Sorted Set, Set, HyperLogLog, Stream. Mỗi cấu trúc giải một loại bài toán, và chọn đúng thì không cần viết code ở ứng dụng. Có kết quả lệnh chạy thật trên Redis 8.",
  openingQuiz: {
    question: "Redis chỉ là cache dạng key-value?",
    options: [
      "Đúng, chỉ có chuỗi",
      "Không, nó có nhiều cấu trúc dữ liệu (Hash, List, Set, Sorted Set, Stream...) với các thao tác nguyên tử",
      "Đúng, nhưng nhanh hơn database",
      "Không, nó là database quan hệ",
    ],
    answer: 1,
    explain: "Sức mạnh của Redis là các cấu trúc dữ liệu có thao tác nguyên tử, như tăng bộ đếm, xếp hạng, đếm duy nhất, hàng đợi.",
  },
  roadmap: [
    "Chặng 1: String và Hash. Bộ đếm nguyên tử và lưu object.",
    "Chặng 2: Sorted Set, Set và HyperLogLog. Xếp hạng và đếm người dùng duy nhất.",
    "Chặng 3: Pub/Sub và Stream, rồi bài tập chọn cấu trúc.",
  ],
  sections: [
    {
      id: "string-incr",
      scene: "string-incr",
      title: "String và INCR: bộ đếm nguyên tử",
      intro: [
        "**String là kiểu dữ liệu cơ bản nhất của Redis, dùng để lưu một giá trị và hỗ trợ tăng số bằng lệnh `INCR` nguyên tử trên server.**",
        "### Ví dụ: tăng bộ đếm",
        "Đọc bằng `GET`, cộng ở ứng dụng rồi ghi bằng `SET` là hai bước riêng trên Redis:",
        "```text\nGET cnt\n# Hai client cùng đọc 5.\nSET cnt 6\n# Cả hai cùng ghi 6, mất một lần tăng.",
        "- Hai client có thể đọc cùng một giá trị trước khi client nào kịp ghi.",
        "- Cả hai cùng ghi giá trị đã cộng 1, nên một lần tăng bị ghi đè.",
        "### Cách sửa: để Redis tăng số",
        "```text\nINCR cnt",
        "- **Nguyên tử** nghĩa là thao tác tăng diễn ra trọn vẹn trên server, client khác không chen vào giữa bước đọc và ghi.",
        "| Cách tăng | Thao tác trên Redis | Khi nhiều client cùng tăng |\n|---|---|---|\n| `GET` rồi `SET` | Đọc và ghi bằng hai lệnh riêng | Có thể ghi đè, mất lần tăng |\n| `INCR` | Tăng số bằng một lệnh nguyên tử | Không mất lần tăng do client chen ngang |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> String là kiểu dữ liệu cơ bản nhất của Redis. Với giá trị số, em dùng `INCR` để tăng nguyên tử trên server. Nếu dùng `GET` rồi `SET` ở ứng dụng, nhiều client có thể đọc cùng giá trị rồi ghi đè nhau. `INCR` gộp thao tác tăng vào một lệnh nên tránh được lỗi đó.",
      ],
      predict: {
        question: "4 client chạy cùng lúc, mỗi client làm 2000 lần `GET cnt` rồi `SET cnt v+1`. Giá trị cuối của `cnt` là bao nhiêu?",
        options: [
          "Đúng 8000",
          "Ít hơn 8000 khá nhiều, vì các client ghi đè nhau",
          "Nhiều hơn 8000",
          "Redis báo lỗi xung đột",
        ],
        answer: 1,
        explain: "Hai client cùng đọc 5 thì cùng ghi 6, mất một lần tăng. Lặp lại hàng nghìn lần là mất rất nhiều.",
      },
      widgetTitle: "4 client, mỗi client tăng 2000 lần",
      compare: [
        way(
          "GET rồi SET",
          `v = GET cnt          # client A đọc 5
SET cnt v+1          # client B cũng đọc 5, cả hai cùng ghi 6`,
          [
            ask("4 client, mỗi client tăng 2000 lần", bad("Đã chạy: tổng chỉ **2781** thay vì 8000. Hai bước đọc và ghi tách rời nên các client ghi đè nhau.")),
          ],
          "Đọc rồi ghi ở ứng dụng là check-then-act (kiểm tra giá trị rồi hành động dựa trên nó, trong khi giá trị có thể đã đổi giữa hai bước), không an toàn.",
        ),
        way(
          "INCR",
          `INCR cnt             # server tăng trong một lệnh, không ai chen vào được
INCRBY views 10`,
          [
            ask("4 client, mỗi client tăng 2000 lần", ok("Đã chạy: đúng **8000**. Redis xử lý lệnh tuần tự trên một luồng nên mỗi lệnh là nguyên tử.")),
            ask("Đặt thời hạn", ok("`SET k v EX 100` đặt giá trị và thời hạn trong một lệnh. Đã chạy: `TTL k` ra `100`.")),
          ],
          "Để Redis tự tăng, ứng dụng không cần khoá.",
        ),
      ],
      after: [
        "Dùng cho đếm lượt xem, số lần gọi API, sinh ID tăng dần. Ý tưởng chung: **đưa phép tính tới dữ liệu** thay vì kéo dữ liệu về ứng dụng.",
      ],
      trap: {
        title: "Đọc, sửa, ghi ở ứng dụng",
        text: "Mỗi khi thấy mình viết `GET` rồi `SET` dựa trên giá trị vừa đọc, hãy tìm lệnh nguyên tử tương ứng (`INCR`, `HINCRBY`, `SETNX`: ghi nếu key chưa có) hoặc dùng Lua (script nhỏ chạy trên server Redis như một lệnh nguyên tử, xem bài Redis Patterns).",
      },
      quiz: {
        question: "Vì sao `INCR` an toàn hơn `GET` rồi `SET`?",
        options: [
          "Vì nó thực hiện đọc và ghi trong một lệnh nguyên tử trên server",
          "Vì nó nhanh hơn",
          "Vì nó dùng nhiều thread",
          "Vì nó có khoá phân tán",
        ],
        answer: 0,
        explain: "Đã chạy: `INCR` ra đúng 8000, còn `GET`+`SET` chỉ ra 2781 vì các client ghi đè nhau.",
      },
    },
    {
      id: "hash",
      scene: "hash",
      title: "Hash: một object nhiều field",
      intro: [
        "**Hash là cấu trúc Redis lưu nhiều cặp field (trường dữ liệu) và giá trị dưới một key, giúp đọc hoặc sửa từng phần của object mà không đụng các field còn lại.**",
        "### Ví dụ: hồ sơ người dùng",
        "```text\nHSET user:1 name An age 30 city HN\nHGET user:1 name\nHINCRBY user:1 age 1",
        "- `HSET` lưu các field của hồ sơ dưới cùng key `user:1`.",
        "- `HGET` đọc riêng field `name`.",
        "- `HINCRBY` tăng riêng field `age`, không sửa `name` hay `city`.",
        "### String và Hash khác nhau ở đâu?",
        "| Cấu trúc | Dữ liệu dưới một key | Cách truy cập |\n|---|---|---|\n| String | Một giá trị | Đọc hoặc ghi giá trị đó |\n| Hash | Nhiều cặp field và giá trị | Đọc hoặc sửa từng field của object |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Hash lưu nhiều cặp field và giá trị dưới một key trong Redis. Em dùng nó cho object như hồ sơ người dùng khi hay đọc hoặc sửa từng field. Ví dụ, đọc tên bằng `HGET` hoặc tăng tuổi bằng `HINCRBY` mà không đụng các field còn lại. String thì lưu một giá trị dưới mỗi key, không có thao tác theo field như Hash.",
      ],
      widgetTitle: "Cập nhật tuổi của người dùng",
      compare: [
        way(
          "Cả object là một chuỗi JSON",
          `SET user:1 '{"name":"An","age":30,"city":"HN"}'
# đổi tuổi: GET, parse, sửa, serialize, SET lại cả chuỗi`,
          [
            ask("Chỉ đổi tuổi", bad("Phải đọc và ghi lại **cả object**, và hai client cùng sửa hai field khác nhau có thể ghi đè nhau.")),
            ask("Chỉ cần tên", bad("Vẫn phải tải cả chuỗi về rồi mới lấy tên.")),
          ],
          "Mọi thao tác đều ở mức cả object.",
        ),
        way(
          "Hash",
          `HSET user:1 name An age 30 city HN
HGET user:1 name
HINCRBY user:1 age 1`,
          [
            ask("Chỉ đổi tuổi", ok("Đã chạy: `HINCRBY user:1 age 1` ra `31`, chỉ đụng field `age`, nguyên tử.")),
            ask("Chỉ cần tên", ok("Đã chạy: `HGET user:1 name` ra `An`. Không phải tải các field khác.")),
          ],
          "Thao tác theo từng field, nguyên tử và gọn.",
        ),
      ],
      after: [
        "Hash không hỗ trợ lồng sâu: một field là chuỗi hoặc số. Object lồng nhiều tầng thì dùng JSON (RedisJSON) hoặc tách key.",
      ],
      trap: {
        title: "Hash khổng lồ làm nghẽn",
        text: "`HGETALL` trên Hash có hàng triệu field tải hết về một lần, và Redis xử lý trên một luồng nên chặn các lệnh khác. Cách xử lý nằm ở phần big key bên dưới.",
      },
      quiz: {
        question: "Khi nào Hash tốt hơn lưu cả object thành một chuỗi JSON?",
        options: [
          "Khi hay đọc hoặc sửa từng field riêng lẻ",
          "Khi object lồng nhiều tầng",
          "Khi object rất nhỏ",
          "Khi cần mã hoá",
        ],
        answer: 0,
        explain: "Hash cho thao tác theo field (`HGET`, `HINCRBY`) mà không phải đọc ghi cả object.",
      },
      parts: [
        {
          id: "big-key",
          senior: true,
          title: "Big key: một key khổng lồ làm Redis đứng",
          intro: [
            "**Big key là một key chứa quá nhiều dữ liệu, như hash, set, list hoặc zset có hàng triệu phần tử hay hàng trăm MB, khiến lệnh xử lý key đó có thể chặn các client khác.**",
            "### Ví dụ: xoá một Hash khổng lồ",
            "```text\n# cart:all là Hash khổng lồ cần xoá.\nDEL cart:all",
            "- Redis xử lý lệnh trên **một luồng chính**: một lệnh chậm có thể khiến mọi client khác phải chờ.",
            "- `DEL` giải phóng bộ nhớ của key lớn ngay trên luồng chính, nên Redis bị chặn trong lúc đó.",
            "### Cách sửa: xoá bằng `UNLINK`",
            "```text\n# Dùng thay DEL khi cần xoá key lớn.\nUNLINK cart:all",
            "- `UNLINK` gỡ key khỏi **keyspace** (tập các key Redis đang quản lý) ngay, rồi giải phóng bộ nhớ ở luồng nền.",
            "| Lệnh xoá | Gỡ key | Giải phóng bộ nhớ |\n|---|---|---|\n| `DEL` | Trong lệnh xoá | Trên luồng chính, có thể chặn mọi client |\n| `UNLINK` | Ngay khi xử lý lệnh | Ở luồng nền |",
            "| Lệnh đọc | Phạm vi dữ liệu | Rủi ro trên big key |\n|---|---|---|\n| `HGETALL`, `SMEMBERS`, `LRANGE key 0 -1` | Toàn bộ key | Tốn băng thông, chặn luồng chính |\n| `HSCAN`, `SSCAN`, `ZSCAN` | Duyệt từng phần | Không kéo toàn bộ key về một lần |",
            "### Đọc từng phần thay vì lấy hết",
            "```text\nHSCAN cart:all 0\nSSCAN members:all 0\nZSCAN ranking:all 0",
            "- Dùng `HSCAN`, `SSCAN`, `ZSCAN` để duyệt từng phần của Hash, Set hoặc Sorted Set.",
            "- `0` bắt đầu lượt duyệt. Mỗi lần sau dùng cursor (vị trí duyệt) Redis trả về, đến khi cursor về `0`.",
            "### Chia nhỏ và tìm big key",
            "```text\n# Chia theo bucket (nhóm nhỏ), đặt key theo mẫu:\n# cart:{userId}:{n}\n\nredis-cli --bigkeys\nredis-cli MEMORY USAGE cart:all",
            "- Hash gom nhiều field vào một key rất tiện, nhưng cần chia nhỏ trước khi một key chứa hàng triệu field.",
            "- Dùng các key theo bucket như `cart:{userId}:{n}` thay cho một Hash khổng lồ.",
            "- `redis-cli --bigkeys` tìm key lớn; `MEMORY USAGE <key>` kiểm tra bộ nhớ của một key.",
            "### Bẫy hay gặp",
            "- **Đọc toàn bộ big key:** `HGETALL`, `SMEMBERS`, `LRANGE key 0 -1` kéo hết dữ liệu về, vừa tốn băng thông vừa chặn luồng chính.",
            "- **Xoá bằng `DEL` trên key lớn:** giải phóng bộ nhớ đồng bộ khiến các client khác phải chờ.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Big key là key có hàng triệu phần tử hoặc hàng trăm MB, nên lệnh xử lý nó có thể chặn client khác vì Redis dùng một luồng chính. Em dùng `UNLINK` thay `DEL` để gỡ key ngay và giải phóng bộ nhớ ở luồng nền. Khi đọc, em dùng `HSCAN`, `SSCAN`, `ZSCAN` thay cho lệnh lấy toàn bộ key. Em cũng chia dữ liệu theo bucket và tìm key lớn bằng `redis-cli --bigkeys` hoặc `MEMORY USAGE <key>`.",
          ],
          widgetTitle: "Xoá một hash 2.000.000 field",
          compare: [
            way(
              "DEL",
              `DEL bigA        # hash 2.000.000 field`,
              [
                ask("Thời gian xoá", bad("Đã chạy: khoảng 0,9 giây trên máy tác giả (gồm cả thời gian chạy `redis-cli`). `LATENCY LATEST` ghi nhận một sự kiện `command` 924 ms: trong thời gian đó Redis không trả lời client nào.")),
              ],
              "Giải phóng bộ nhớ diễn ra trên luồng chính.",
            ),
            way(
              "UNLINK",
              `UNLINK bigB     # cùng cấu trúc, 2.000.000 field`,
              [
                ask("Thời gian xoá", ok("Đã chạy: khoảng 8 ms (gồm cả thời gian chạy `redis-cli`). Key biến mất khỏi keyspace ngay, bộ nhớ được giải phóng ở luồng nền.")),
                ask("Tìm key này từ đầu", ok("Đã chạy: `redis-cli --bigkeys` báo `Biggest hash found \"bigA\" has 2000000 fields`; `MEMORY USAGE` ra khoảng 106,5 triệu byte (gần 102 MiB).")),
              ],
              "Cùng dữ liệu, cùng kết quả, nhưng không chặn Redis.",
            ),
          ],
          after: [
            "Đã chạy trên Redis 8.6.2, một máy, hai hash cùng cấu trúc (mỗi hash 2.000.000 field), không bật lưu đĩa. Thời gian cụ thể phụ thuộc máy; điều cần nhớ là hiệu số giữa chặn và không chặn.",
          ],
          takeaway: {
            lines: [
              "Redis một luồng chính: big key + `DEL` hoặc `HGETALL` là đứng cả hệ thống. Xoá bằng `UNLINK`, đọc bằng `*SCAN`, và chia nhỏ key từ đầu.",
            ],
          },
          quiz: {
            question: "Cần xoá một set 5 triệu phần tử trên Redis đang phục vụ production. Cách an toàn nhất?",
            options: [
              "`DEL key`",
              "`UNLINK key`",
              "`FLUSHALL`",
              "`SMEMBERS key` rồi xoá từng phần tử ở ứng dụng",
            ],
            answer: 1,
            explain: "`UNLINK` gỡ key ngay và giải phóng bộ nhớ ở luồng nền. `DEL` giải phóng đồng bộ trên luồng chính nên chặn mọi client.",
          },
        },
      ],
    },
    {
      id: "zset",
      scene: "zset",
      title: "Sorted Set: bảng xếp hạng",
      intro: [
        "**Sorted Set (ZSET) là tập hợp Redis trong đó mỗi phần tử có score (điểm số) và thứ tự luôn được giữ theo điểm, giúp truy vấn bảng xếp hạng mà không phải tự sắp xếp lại.**",
        "### Ví dụ: bảng xếp hạng người chơi",
        "```text\nZADD lb 120 an 300 binh 210 chi 50 dung\nZREVRANGE lb 0 2 WITHSCORES\nZREVRANK lb an\nZINCRBY lb 200 an",
        "- `ZADD` lưu phần tử cùng điểm số.",
        "- `ZREVRANGE` lấy nhóm điểm cao nhất; `ZREVRANK` tìm hạng của một phần tử.",
        "- `ZINCRBY` tăng điểm, Sorted Set vẫn giữ thứ tự theo điểm mới.",
        "### Hash và Sorted Set",
        "| Cấu trúc | Cách tổ chức dữ liệu | Khi nên dùng |\n|---|---|---|\n| Hash | Các field của một object, không xếp thứ tự giữa các object | Đọc hoặc sửa từng field |\n| Sorted Set | Các phần tử luôn có thứ tự theo điểm | Bảng xếp hạng, hàng đợi ưu tiên, cửa sổ thời gian |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Sorted Set là tập hợp mà mỗi phần tử có một điểm số và Redis luôn giữ thứ tự theo điểm. Em dùng nó cho bảng xếp hạng để lấy nhóm điểm cao hoặc tìm hạng mà không tự sắp xếp ở ứng dụng. Nó cũng hợp với hàng đợi ưu tiên và cửa sổ thời gian. Hash lưu các field của object, nhưng không giữ thứ tự giữa các object như Sorted Set.",
      ],
      widgetTitle: "Bảng xếp hạng người chơi",
      compare: [
        way(
          "Sắp xếp ở ứng dụng",
          `# điểm lưu trong database
SELECT user, score FROM scores;   -- tải hết về
# sắp xếp trong Java, lấy top 3, tìm hạng của An`,
          [
            ask("Lấy top 3", bad("Tải toàn bộ dữ liệu rồi sắp xếp mỗi lần hỏi, tốn khi có hàng triệu người chơi.")),
            ask("Điểm thay đổi liên tục", bad("Mỗi lần đổi điểm phải sắp xếp lại hoặc ghi database.")),
          ],
          "Việc sắp xếp lặp lại ở ứng dụng.",
        ),
        way(
          "Sorted Set",
          `ZADD lb 120 an 300 binh 210 chi 50 dung
ZREVRANGE lb 0 2 WITHSCORES      # top 3
ZREVRANK lb an                   # hạng của An (từ 0)
ZINCRBY lb 200 an                # cộng điểm`,
          [
            ask("Lấy top 3", ok("Đã chạy: `binh 300, chi 210, an 120`. Redis giữ sẵn thứ tự.")),
            ask("Điểm thay đổi liên tục", ok("Đã chạy: `ZREVRANK lb an` ra `2`, sau `ZINCRBY lb 200 an` điểm là `320` và `an` lên đầu bảng.")),
          ],
          "Thứ tự luôn được giữ sẵn, truy vấn top N và hạng đều nhanh.",
        ),
      ],
      after: [
        "Dùng làm bảng xếp hạng, lịch hẹn giờ (điểm là mốc thời gian), và cửa sổ trượt cho rate limit (bài sau).",
      ],
      trap: {
        title: "Hạng bắt đầu từ 0",
        text: "`ZRANK` và `ZREVRANK` trả hạng tính từ **0**. Hiển thị cho người dùng thì cộng 1.",
      },
      quiz: {
        question: "Muốn lấy 10 người điểm cao nhất, dùng lệnh nào?",
        options: ["`ZREVRANGE lb 0 9 WITHSCORES`", "`GET lb`", "`HGETALL lb`", "`SMEMBERS lb`"],
        answer: 0,
        explain: "ZSET giữ sẵn thứ tự theo điểm, `ZREVRANGE` lấy từ cao xuống thấp.",
      },
    },
    {
      id: "counting",
      scene: "counting",
      title: "Set và HyperLogLog: đếm người dùng duy nhất",
      intro: [
        "**Set lưu các phần tử không trùng để đếm chính xác; HyperLogLog đếm gần đúng số phần tử khác nhau để tiết kiệm bộ nhớ.**",
        "Khác với Sorted Set dùng điểm để xếp hạng, ở đây câu hỏi là có bao nhiêu người dùng khác nhau.",
        "### Ví dụ: đếm chính xác bằng Set",
        "```text\nSADD visitors user1 user2 user1\nSCARD visitors",
        "- Set không lưu trùng một phần tử, nên `SCARD` đếm chính xác số người dùng khác nhau.",
        "- Bộ nhớ của Set tăng theo số phần tử.",
        "### Giao và hợp bằng Set",
        "```text\nSADD v:mon user1 user2\nSADD v:tue user2 user3\nSINTER v:mon v:tue\nSUNION v:mon v:tue",
        "- `SINTER` lấy **giao**: những phần tử có trong cả hai Set.",
        "- `SUNION` lấy **hợp**: những phần tử có trong ít nhất một Set, không lặp lại phần tử trùng.",
        "### Đếm gần đúng bằng HyperLogLog",
        "```text\nPFADD hll user1 user2 user1\nPFCOUNT hll",
        "- HyperLogLog đếm số phần tử khác nhau với sai số khoảng **1%**, không phải số đếm chính xác tuyệt đối.",
        "- Bộ nhớ cố định ở mức vài KB, không tăng theo số phần tử như Set.",
        "| Nhu cầu | Set | HyperLogLog |\n|---|---|---|\n| Đếm phần tử khác nhau | Chính xác | Gần đúng, sai số khoảng 1% |\n| Bộ nhớ | Tăng theo số phần tử | Cố định, vài KB |\n| Giao và hợp các phần tử | Có `SINTER`, `SUNION` | Không thay thế Set cho nhu cầu này |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Set lưu các phần tử không trùng nên đếm số người dùng khác nhau chính xác. Nó còn có `SINTER` và `SUNION` để lấy giao và hợp, nhưng bộ nhớ tăng theo số phần tử. HyperLogLog phù hợp khi chỉ cần đếm gần đúng với bộ nhớ cố định vài KB. Đổi lại, em chấp nhận sai số khoảng 1% thay vì kết quả chính xác tuyệt đối.",
      ],
      predict: {
        question: "Đếm 10.000 người dùng duy nhất. Set tốn khoảng 535.590 byte. HyperLogLog tốn khoảng bao nhiêu?",
        options: ["Cũng khoảng 535 KB", "Khoảng 12,8 KB", "Khoảng 5 MB", "Gần 0 byte"],
        answer: 1,
        explain: "HyperLogLog dùng bộ nhớ cố định vài KB, không tăng theo số phần tử. Đổi lại kết quả là gần đúng.",
      },
      widgetTitle: "Đếm 10.000 người dùng duy nhất",
      compare: [
        way(
          "Set (chính xác)",
          `SADD visitors user1 user2 ...
SCARD visitors                    # đếm
SINTER v:mon v:tue                # ai vào cả hai ngày`,
          [
            ask("10.000 người dùng", bad("Đã chạy: tốn khoảng **535.590 byte** bộ nhớ. Số người dùng gấp 100 lần thì bộ nhớ cũng gấp 100 lần.")),
            ask("Ai vào cả hai ngày", ok("Đã chạy: `SINTER` ra `u2 u3`, `SUNION` ra `u1 u2 u3 u4`. Set làm được phép giao và hợp chính xác.")),
          ],
          "Chính xác và có phép giao, nhưng bộ nhớ tăng theo số phần tử.",
        ),
        way(
          "HyperLogLog (gần đúng)",
          `PFADD hll user1 user2 ...
PFCOUNT hll`,
          [
            ask("10.000 người dùng", ok("Đã chạy: `PFCOUNT` ra **10067** (sai số khoảng 0,7%), chỉ tốn khoảng **12.832 byte**, nhỏ hơn Set khoảng 40 lần.")),
            ask("Cần danh sách người dùng cụ thể", bad("Không có: HyperLogLog chỉ cho biết số lượng, không liệt kê được phần tử.")),
          ],
          "Rẻ và cố định bộ nhớ, đổi lại là gần đúng và không liệt kê được.",
        ),
      ],
      after: [
        "Chọn theo nhu cầu: cần danh sách hay cần giao hợp thì Set. Chỉ cần con số lớn như số người xem duy nhất mỗi ngày thì HyperLogLog.",
      ],
      trap: {
        title: "Dùng HyperLogLog khi cần số chính xác",
        text: "Số tiền, số đơn hàng hay bất cứ thứ gì phải khớp tuyệt đối thì không dùng xấp xỉ. HyperLogLog chỉ hợp với thống kê quy mô lớn.",
      },
      quiz: {
        question: "Cần đếm hàng chục triệu lượt xem duy nhất mỗi ngày với bộ nhớ nhỏ, chấp nhận sai số khoảng 1%. Dùng gì?",
        options: ["HyperLogLog", "Set", "List", "Hash"],
        answer: 0,
        explain: "HyperLogLog dùng bộ nhớ cố định (vài KB). Đã chạy: 10.000 phần tử chỉ tốn khoảng 12,8 KB so với 535 KB của Set.",
      },
    },
    {
      id: "stream",
      scene: "stream",
      title: "Pub/Sub và Stream: truyền thông điệp",
      intro: [
        "**Pub/Sub và Stream là hai cách Redis chuyển thông điệp từ service sang worker: Pub/Sub chỉ gửi tới người đang nghe, còn Stream lưu thông điệp để đọc lại và theo dõi xử lý.**",
        "### Ví dụ: gửi thông điệp bằng Pub/Sub",
        "```text\n# Client nhận đăng ký nghe trước:\nSUBSCRIBE news\n\n# Client gửi chạy lệnh riêng:\nPUBLISH news hello",
        "- **Pub/Sub** (publish/subscribe, gửi và đăng ký nhận) không lưu thông điệp.",
        "- Chỉ người nghe đang online lúc gửi mới nhận được. Giống phát thanh: không nghe lúc đó thì bỏ lỡ.",
        "### Lưu thông điệp bằng Stream",
        "```text\nXADD orders * id 1 total 100\nXGROUP CREATE orders workers 0\nXREADGROUP GROUP workers w1 COUNT 1 STREAMS orders >\n# Sau khi xử lý, gọi XACK orders workers với ID thông điệp vừa nhận.",
        "- **Stream** là nhật ký có lưu thông điệp, nên có thể đọc lại.",
        "- **Consumer group** (nhóm nhận thông điệp) chia việc giữa các worker.",
        "- `XACK` xác nhận một thông điệp đã được xử lý trong group.",
        "| Khả năng | Pub/Sub | Stream |\n|---|---|---|\n| Lưu thông điệp | Không | Có |\n| Worker chưa online lúc gửi | Bỏ lỡ thông điệp | Có thể đọc thông điệp đã lưu |\n| Chia việc bằng consumer group | Không có cơ chế này | Có |\n| Xác nhận xử lý và đọc lại | Không | Có `XACK` và khả năng đọc lại |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Pub/Sub gửi thông điệp tới những người đang online và đăng ký nghe, nhưng không lưu lại. Em hình dung nó như phát thanh: bỏ lỡ lúc gửi thì không nhận được sau đó. Stream lưu thông điệp để worker đọc lại, chia việc bằng consumer group và xác nhận xử lý bằng `XACK`. Em chọn Pub/Sub khi có thể bỏ lỡ thông điệp, còn Stream khi cần lưu và theo dõi việc xử lý.",
      ],
      widgetTitle: "Gửi đơn hàng cho worker",
      compare: [
        way(
          "Pub/Sub",
          `PUBLISH news "hello"      # trả về số người đang nghe`,
          [
            ask("Chưa có ai đang nghe", bad("Đã chạy: `PUBLISH` ra `0`. Thông điệp **biến mất**, không ai nhận được và không lưu lại.")),
            ask("Worker khởi động chậm", bad("Thông điệp gửi trước khi worker online sẽ mất.")),
          ],
          "Nhanh và nhẹ, nhưng mất thông điệp nếu không có ai đang nghe.",
        ),
        way(
          "Stream và consumer group",
          `XADD orders * id 1 total 100
XADD orders * id 2 total 250
XGROUP CREATE orders workers 0
XREADGROUP GROUP workers w1 COUNT 1 STREAMS orders >
XACK orders workers <id>`,
          [
            ask("Chưa có ai đang nghe", ok("Đã chạy: `XADD` lưu lại, `XLEN orders` ra `2`. Worker đến sau vẫn đọc được.")),
            ask("Worker xử lý xong hay chưa", ok("Đã chạy: sau `XREADGROUP`, `XPENDING` ra `1` thông điệp chưa xác nhận. Sau `XACK` còn `0`. Worker chết giữa chừng thì thông điệp vẫn nằm ở trạng thái pending (chưa xong) trong nhóm.")),
            ask("Worker w1 nhận đơn 7 rồi tắt; w2 đọc `>`", bad("Đã chạy (Redis 7.4): `XREADGROUP ... w2 ... >` trả rỗng. Dấu `>` chỉ đưa thông điệp **mới** chưa giao cho ai; đơn 7 đã giao cho w1 nên vẫn pending dưới tên w1 và không tự chuyển sang w2.")),
            ask("w2 dùng `XAUTOCLAIM` sau khi đơn 7 nhàn rỗi đủ lâu", ok("Đã chạy: `XAUTOCLAIM orders workers w2 60000 0` (min-idle 60 giây, mới 2 giây) ra rỗng; `XAUTOCLAIM ... w2 1000 0` (min-idle 1 giây) giao đơn 7 cho w2. w2 lưu kết quả đơn 7 rồi `XACK` ra `1`, `XPENDING` về `0`.")),
          ],
          "Có lưu, có chia việc theo nhóm, có xác nhận.",
        ),
      ],
      after: [
        "**Pending không tự chuyển sang worker khác.** Muốn việc của worker đã chết được làm tiếp, một worker khác phải **nhận lại** thông điệp pending đã quá hạn bằng `XAUTOCLAIM` (hoặc `XCLAIM`), xử lý, rồi mới `XACK`. Tham số min-idle là thời gian thông điệp đã nằm chờ không được xác nhận; đặt lớn hơn thời gian xử lý bình thường, kẻo cướp việc của worker còn sống. Nên xử lý idempotent, vì worker cũ có thể chỉ chậm chứ chưa chết và vẫn ghi kết quả.",
        "Hàng đợi đơn giản hơn nữa thì dùng **List**: `RPUSH jobs a b c` thêm vào cuối, `LPOP jobs` lấy từ đầu, nên vào trước ra trước. Đã chạy: `RPUSH` ra `3`, hai lần `LPOP` ra `a` rồi `b`, `LLEN` còn `1`. Đổi lại List không có consumer group hay xác nhận: worker lấy ra rồi chết là mất việc đó.",
        "Cần độ bền và tính năng phong phú (nhiều partition, giữ lâu, replay lớn) thì Kafka phù hợp hơn. Stream hợp cho hàng đợi nhẹ ngay trong hạ tầng Redis đã có.",
      ],
      takeaway: {
        lines: ["Thông điệp không được mất thì dùng Stream (hoặc Kafka). Pub/Sub chỉ hợp khi mất một thông điệp cũng không sao."],
      },
      trap: {
        title: "Dùng Pub/Sub cho việc không được mất",
        text: "Việc quan trọng như đơn hàng, thanh toán không nên đi qua Pub/Sub. Dùng Stream (hoặc Kafka) để có lưu trữ và xác nhận.",
      },
      quiz: {
        question: "Vì sao Pub/Sub không hợp để truyền đơn hàng cần xử lý chắc chắn?",
        options: [
          "Vì thông điệp không được lưu, ai không đang nghe sẽ mất",
          "Vì nó chậm",
          "Vì nó chỉ dùng được một subscriber",
          "Vì nó cần Lua",
        ],
        answer: 0,
        explain: "Đã chạy: `PUBLISH` khi chưa có người nghe trả `0` và thông điệp mất. Stream thì lưu lại, và thông điệp chưa `XACK` còn nằm pending để worker khác nhận lại bằng `XAUTOCLAIM`.",
      },
    },
    {
      id: "chon-cau-truc",
      scene: "chon-cau-truc",
      title: "Bài tập: bài toán này dùng cấu trúc nào?",
      intro: [
        "**Chọn cấu trúc Redis theo thao tác dữ liệu cần có, để lệnh của Redis giải quyết đúng bài toán.**",
        "### Ví dụ: chọn theo thao tác",
        "```text\nINCR views:post:1\nHGET user:1 name\nRPUSH jobs task-1\nSADD liked:post:1 user-1\nZREVRANGE leaderboard 0 9 WITHSCORES\nPFCOUNT visitors:today\nXREADGROUP GROUP workers w1 STREAMS orders >",
        "- `INCR`: tăng bộ đếm nguyên tử.",
        "- `HGET`: đọc một field của object.",
        "- `RPUSH` và `LPOP`: hàng đợi đơn giản, vào trước ra trước.",
        "- `SADD`: tập phần tử không trùng.",
        "- `ZREVRANGE`: lấy phần tử điểm cao nhất trong Sorted Set.",
        "- `PFCOUNT`: đếm gần đúng bằng HyperLogLog.",
        "- `XREADGROUP`: đọc Stream trong consumer group để nhiều worker chia việc.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chọn cấu trúc Redis theo thao tác cần có. Bộ đếm đồng thời dùng String với `INCR`, object cần đọc hoặc sửa từng field dùng Hash, còn hàng đợi FIFO đơn giản dùng List. Em chọn Set khi cần phần tử không trùng, Sorted Set khi cần xếp hạng, và HyperLogLog khi chỉ cần số đếm gần đúng với bộ nhớ cố định. Nếu thông điệp phải được lưu để nhiều worker xử lý và xác nhận, em dùng Stream với consumer group và `XACK`.",
      ],
      widgetTitle: "Chọn cấu trúc dữ liệu",
      drill: {
        choices: ["String", "Hash", "List", "Set", "Sorted Set", "HyperLogLog", "Stream"],
        summary: "Nhìn thao tác cần có: tăng nguyên tử, theo field, FIFO, không trùng, xếp hạng, đếm xấp xỉ, hay nhật ký có xác nhận.",
        items: [
          { q: "Đếm lượt xem một bài viết, nhiều request cùng lúc.", a: "String", why: "`INCR` nguyên tử trên một khoá." },
          { q: "Hồ sơ người dùng gồm tên, tuổi, thành phố, hay sửa từng trường.", a: "Hash", why: "Thao tác theo từng field." },
          { q: "Hàng đợi công việc đơn giản, vào trước ra trước.", a: "List", why: "`RPUSH` và `LPOP`." },
          { q: "Danh sách bài viết mà người dùng đã thích, không trùng, cần kiểm tra thành viên nhanh.", a: "Set", why: "Phần tử duy nhất, `SISMEMBER`." },
          { q: "Bảng xếp hạng người chơi cập nhật điểm liên tục.", a: "Sorted Set", why: "Giữ sẵn thứ tự theo điểm." },
          { q: "Đếm hàng chục triệu người xem duy nhất mỗi ngày với bộ nhớ nhỏ.", a: "HyperLogLog", why: "Bộ nhớ cố định, sai số khoảng 1%." },
          { q: "Nhật ký đơn hàng nhiều worker cùng xử lý, không được mất và có xác nhận.", a: "Stream", why: "Consumer group, `XACK`, thông điệp pending." },
        ],
      },
    },
  ],
  cards: [
    { q: "Vì sao dùng INCR thay vì GET rồi SET?", a: "INCR nguyên tử trên server. GET rồi SET là hai bước, nhiều client ghi đè nhau (đo: 4 client x 2000 lần ra 2781 thay vì 8000)." },
    { q: "Khi nào dùng Hash?", a: "Object có nhiều field, hay đọc hay sửa từng field (HGET, HINCRBY). Không lồng nhiều tầng, và tránh HGETALL trên Hash khổng lồ." },
    { q: "Sorted Set dùng cho gì?", a: "Bảng xếp hạng, hàng đợi ưu tiên, cửa sổ thời gian. Thứ tự luôn được giữ sẵn: ZADD, ZREVRANGE, ZREVRANK (hạng bắt đầu từ 0)." },
    { q: "Set khác HyperLogLog thế nào?", a: "Set chính xác, liệt kê và giao hợp được nhưng bộ nhớ tăng theo số phần tử (10.000 người ~ 535 KB). HyperLogLog gần đúng (~1%) với bộ nhớ cố định (~12,8 KB), chỉ cho số lượng." },
    { q: "Pub/Sub khác Stream thế nào?", a: "Pub/Sub không lưu, ai không nghe sẽ mất thông điệp (PUBLISH trả 0). Stream có lưu, consumer group, XACK, và pending; worker khác phải XAUTOCLAIM thông điệp pending quá hạn rồi mới xử lý và XACK." },
    { q: "Nên dùng Redis Stream hay Kafka?", a: "Stream hợp cho hàng đợi nhẹ khi đã có Redis. Cần độ bền cao, nhiều partition, lưu lâu và replay lớn thì dùng Kafka." },
  ],
  modelAnswer:
    "Em chọn cấu trúc Redis theo thao tác cần có. Bộ đếm dùng INCR vì nó nguyên tử, GET rồi SET ở ứng dụng thì các client ghi đè nhau. Object dùng Hash để sửa từng field. Bảng xếp hạng dùng Sorted Set vì thứ tự được giữ sẵn. Đếm duy nhất chính xác dùng Set, còn đếm hàng chục triệu thì dùng HyperLogLog với bộ nhớ cố định và sai số khoảng 1%. Truyền thông điệp không được mất thì dùng Stream với consumer group và XACK, không dùng Pub/Sub vì thông điệp không được lưu.",
};
