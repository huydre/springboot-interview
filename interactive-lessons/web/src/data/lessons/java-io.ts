import timeline from "../timelines/java-io.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every Java snippet and output below was run on JDK 21 (IoDemo.java with -Xmx64m on a 58 MB file, Mask.java, and a two-version Person class serialized then read back).
export const javaIo: Lesson = {
  slug: "java-io",
  crumb: "I/O, Charset, Serialization",
  videoDir: "/videos/java-io",
  videoVersion: "44bf375d",
  scenes: timeline as Scene[],
  title: "I/O, Charset và Serialization",
  subtitle:
    "Đọc ghi file và stream đúng cách: try-with-resources, charset, file lớn, ByteBuffer, và những bẫy của Java Serialization mà người phỏng vấn hay hỏi.",
  openingQuiz: {
    question: "Trong `try { ... } finally { r.close(); }`, nếu cả thân `try` lẫn `close()` đều ném exception, exception nào bạn thấy?",
    options: [
      "Exception của thân `try`",
      "Exception của `close()`, exception gốc bị mất",
      "Cả hai cùng được báo",
      "Không có exception nào",
    ],
    answer: 1,
    explain: "Đã chạy: `finally` ném `close failed` và che mất `work failed`. `try-with-resources` giữ exception gốc và gắn lỗi của `close()` vào `getSuppressed()`.",
  },
  roadmap: [
    "Chặng 1: try-with-resources và charset. Đóng tài nguyên đúng, và đọc chữ tiếng Việt không bị vỡ.",
    "Chặng 2: file lớn và `ByteBuffer`. Đọc theo luồng, và cái bẫy `flip()`.",
    "Chặng 3: Serialization. `transient`, `serialVersionUID` và rủi ro bảo mật.",
  ],
  sections: [
    {
      id: "twr",
      scene: "twr",
      title: "try-with-resources: đóng tài nguyên không mất lỗi gốc",
      intro: [
        "**try-with-resources là cách tự đóng tài nguyên sau khi dùng, đồng thời giữ lỗi gốc nếu cả công việc lẫn `close()` đều lỗi.**",
        "### Ví dụ: công việc lỗi, đóng tài nguyên cũng lỗi",
        "```java\nclass Res implements AutoCloseable {\n    public void close() {\n        throw new RuntimeException(\"close failed\");\n    }\n}\n\nclass Example {\n    static void oldWay() {\n        Res r = new Res();\n        try {\n            throw new RuntimeException(\"work failed\");\n        } finally {\n            r.close();\n        }\n    }\n\n    static void fixedWay() {\n        try (Res r = new Res()) {\n            throw new RuntimeException(\"work failed\");\n        }\n    }\n}",
        "- File, kết nối database và stream là **tài nguyên có hạn**: mở ra thì phải đóng bằng `close()`.",
        "- Quên đóng có thể làm hết kết nối, file bị khoá hoặc bộ nhớ không được giải phóng.",
        "### Vì sao try / finally làm mất lỗi gốc?",
        "- `finally` vẫn chạy dù thân `try` có lỗi hay không, nên cách cũ đặt `close()` tại đây.",
        "- Thân `try` ném lỗi A là `work failed`, rồi `close()` ném lỗi B là `close failed`.",
        "- Trong ví dụ này, chỉ một exception đi ra ngoài: lỗi B ném trong `finally` thay thế lỗi A, dù A mới là nguyên nhân cần tìm.",
        "Giống báo cáo sự cố chỉ ghi \"khoá cửa bị kẹt\" mà không ghi \"nhà đang cháy\".",
        "### So sánh hai cách",
        "| Tình huống | try / finally | try-with-resources |\n|---|---|---|\n| Đóng tài nguyên | Tự viết `close()` trong `finally` | Tự gọi `close()` |\n| Cả thân và `close()` đều lỗi | Lỗi đóng che mất lỗi gốc | Giữ lỗi gốc, gắn kèm lỗi đóng |\n| Mở A rồi B | Tự quản lý thứ tự đóng | Đóng B trước, A sau |",
        "- **Suppressed exception** (exception phụ đi kèm) là lỗi đóng được gắn vào exception gốc; lấy ra bằng `e.getSuppressed()`.",
        "- Đóng ngược thứ tự khai báo vì B thường dựa trên A, ví dụ `Statement` dựa trên `Connection`.",
        "Ví dụ tương tác bên dưới cho thấy bản try / finally mất lỗi nào và bản try-with-resources giữ lỗi nào khi cả thân `try` lẫn `close()` đều lỗi.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng try-with-resources để tự đóng tài nguyên, tránh rò rỉ. Nếu thân try và close() cùng lỗi, lỗi gốc vẫn được ném ra, còn lỗi đóng nằm trong getSuppressed(). Nhiều tài nguyên được đóng ngược thứ tự khai báo. Cách này không cần tự viết finally để đóng và không che mất nguyên nhân ban đầu.", 
      ],
      widgetTitle: "Thân try lỗi và close() cũng lỗi",
      board: {
        "title": "try-with-resources: đóng đúng thứ tự, giữ lỗi gốc",
        "highlight": "giữ lỗi gốc",
        "chips": [
          "Đóng ngược thứ tự khai báo",
          "getSuppressed()"
        ],
        "cards": [
          {
            "title": "Mở A rồi B",
            "diagram": {
              "kind": "flow",
              "steps": [
                "mở A",
                "mở B",
                "chạy thân try"
              ],
              "ok": [
                "close() thành công",
                "Đóng B rồi đóng A"
              ],
              "bad": [
                "close() cũng lỗi",
                "Gắn vào suppressed"
              ]
            },
            "notes": [
              "B thường dựa trên A, ví dụ `Statement` dựa trên `Connection`.",
              "Exception chính không bị đè mất."
            ],
            "takeaway": "Lỗi gốc được giữ lại"
          }
        ],
        "conclusion": "**Kết luận:** dùng try-with-resources thay cho try/finally để không mất exception gốc."
      },
      compare: [
        way(
          "try / finally",
          `try {
  throw new RuntimeException("work failed");
} finally {
  r.close();                  // close() cũng ném exception
}`,
          [
            ask("Cả thân try và close() đều lỗi", bad("Đã chạy: bạn chỉ thấy `close failed`. Exception gốc `work failed` **bị mất**, rất khó tìm nguyên nhân.")),
            ask("Nhiều tài nguyên", bad("Phải tự lồng nhiều `try/finally` và tự đóng đúng thứ tự.")),
          ],
          "Lỗi của `close()` đè lên lỗi thật sự.",
        ),
        way(
          "try-with-resources",
          `try (Res r = new Res()) {
  throw new RuntimeException("work failed");
}`,
          [
            ask("Cả thân try và close() đều lỗi", ok("Đã chạy: exception thấy được là `work failed`, và lỗi `close failed` nằm trong `getSuppressed()`.")),
            ask("Nhiều tài nguyên", ok("Khai báo nhiều tài nguyên trong ngoặc, Java tự đóng theo thứ tự ngược.")),
          ],
          "Không mất lỗi gốc, và code gọn hơn.",
        ),
      ],
      after: [
        "Tài nguyên phải implement `AutoCloseable`. Dùng cho `InputStream`, `Connection`, `Statement`, `Scanner`, và cả class của riêng bạn.",
      ],
      trap: {
        title: "Quên đóng, hoặc đóng sai chỗ",
        text: "Quên đóng làm rò file descriptor và kết nối. Hãy mặc định dùng try-with-resources cho mọi thứ implement `AutoCloseable`, không viết `finally` tay.",
      },
      quiz: {
        question: "Với try-with-resources, nếu cả thân và `close()` ném exception, exception nào được ném ra?",
        options: [
          "Của `close()`",
          "Của thân try, còn lỗi của `close()` nằm trong suppressed",
          "Không exception nào",
          "Cả hai bị bỏ",
        ],
        answer: 1,
        explain: "Đã chạy: `thrown: work failed | suppressed: close failed`.",
      },
    },
    {
      id: "charset",
      scene: "charset",
      title: "Charset: chữ tiếng Việt bị vỡ vì đâu",
      intro: [
        "**Charset (bảng mã) là quy tắc chuyển giữa byte và chữ, giúp đọc đúng văn bản đã được mã hoá bằng cùng bảng mã.**",
        "### Ví dụ: chỉ rõ charset khi đọc byte UTF-8",
        "```java\nbyte[] bytes = \"Việt Nam\".getBytes(java.nio.charset.StandardCharsets.UTF_8);\nString wrong = new String(bytes, java.nio.charset.StandardCharsets.ISO_8859_1);\nString correct = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);",
        "- Máy tính lưu **byte**, không lưu trực tiếp chữ như ta nhìn thấy.",
        "- Đóng file đúng cách chỉ giải quyết việc quản lý tài nguyên; đọc được byte chưa chắc đã ra đúng chữ.",
        "- Dùng charset sai để đọc byte UTF-8 có thể tạo chữ vỡ, gọi là {{mojibake|mojibake}}.",
        "### Charset mặc định qua các phiên bản",
        "| Phiên bản | Charset mặc định |\n|---|---|\n| Trước JDK 18 | Phụ thuộc hệ điều hành |\n| Từ JDK 18 | UTF-8 trên mọi hệ điều hành |",
        "- Trên Windows tiếng Anh trước JDK 18, charset mặc định có thể là `cp1252`.",
        "- `cp1252` là bảng mã 1 byte cho chữ Latin của Windows, không có đủ chữ tiếng Việt có dấu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Charset quy định cách chuyển byte thành chữ và ngược lại. Đọc dữ liệu UTF-8 bằng charset khác có thể làm vỡ tiếng Việt. Từ JDK 18, Java mặc định dùng UTF-8 trên mọi hệ điều hành, còn bản cũ phụ thuộc hệ điều hành. Em chỉ rõ charset phù hợp với nguồn dữ liệu thay vì dựa vào mặc định.",
      ],
      predict: {
        question: "Chuỗi \"Việt Nam\" có 8 ký tự. Ghi ra bằng UTF-8 thì chiếm bao nhiêu byte?",
        options: ["8 byte", "10 byte", "16 byte", "24 byte"],
        answer: 1,
        explain: "UTF-8 dùng số byte thay đổi theo ký tự: chữ không dấu 1 byte, còn chữ `ệ` cần 3 byte. Nên 8 ký tự thành 10 byte.",
      },
      widgetTitle: "Đọc \"Việt Nam\" bằng hai charset",
      compare: [
        way(
          "Không chỉ rõ charset",
          `new String(bytes);                 // dùng charset mặc định của máy
new FileReader("a.txt");           // cũng vậy (trước JDK 18)`,
          [
            ask("Bản Java cũ trên Windows", bad("Charset mặc định có thể là cp1252: cùng file cho ra chữ khác nhau tuỳ máy.")),
            ask("Đọc nhầm charset", bad("Đã chạy: byte UTF-8 của \"Việt Nam\" đọc bằng ISO-8859-1 ra `Viá»t Nam`.")),
          ],
          "Kết quả phụ thuộc môi trường chạy.",
        ),
        way(
          "Luôn chỉ rõ UTF-8",
          `new String(bytes, StandardCharsets.UTF_8);
Files.readString(path, StandardCharsets.UTF_8);`,
          [
            ask("Chạy trên mọi máy", ok("Cùng file, cùng kết quả ở mọi nơi. Đã chạy: ra `Việt Nam`.")),
            ask("Chữ có dấu chiếm bao nhiêu byte", ok("Đã chạy: 8 ký tự \"Việt Nam\" chiếm **10 byte** trong UTF-8, vì chữ `ệ` cần 3 byte. Đừng đổi byte thành ký tự rồi đếm lẫn nhau.")),
          ],
          "Chỉ rõ charset thì kết quả không phụ thuộc máy.",
        ),
      ],
      after: [
        "Độ dài `String` (`length()`) đếm ký tự, còn độ dài byte phụ thuộc charset. Khi giới hạn kích thước (cột database, header), hãy đếm byte đúng charset.",
      ],
      trap: {
        title: "Dựa vào charset mặc định",
        text: "Dù JDK 18+ đã mặc định UTF-8, code cần chạy trên nhiều phiên bản và nhiều nguồn dữ liệu vẫn nên chỉ rõ `StandardCharsets.UTF_8`.",
      },
      quiz: {
        question: "Đọc byte UTF-8 của chữ \"Việt\" bằng ISO-8859-1 thì ra gì?",
        options: ["Chữ vỡ như `Viá»t`", "Chữ đúng", "Exception", "Chuỗi rỗng"],
        answer: 0,
        explain: "ISO-8859-1 hiểu mỗi byte là một ký tự riêng, nên ký tự dùng nhiều byte trong UTF-8 (như `ệ` cần 3 byte) bị tách thành nhiều ký tự lạ.",
      },
    },
    {
      id: "big-file",
      scene: "big-file",
      title: "File lớn: đọc theo luồng, đừng nạp hết vào bộ nhớ",
      intro: [
        "**Đọc file theo luồng là xử lý từng dòng khi cần thay vì giữ toàn bộ file trong bộ nhớ, để xử lý file có thể gần bằng hoặc lớn hơn bộ nhớ sẵn có.**",
        "### Ví dụ: thay nạp cả file bằng đọc từng dòng",
        "```java\nclass FileExample {\n    static void read(java.nio.file.Path path) throws java.io.IOException {\n        // Nạp toàn bộ file vào bộ nhớ:\n        java.util.List<String> all = java.nio.file.Files.readAllLines(path);\n    }\n\n    static void stream(java.nio.file.Path path) throws java.io.IOException {\n        try (java.util.stream.Stream<String> lines = java.nio.file.Files.lines(path)) {\n            lines.forEach(System.out::println);\n        }\n    }\n}",
        "### Hai cách đọc khác nhau ở đâu?",
        "| Cách | Khi nào đọc? | Dữ liệu giữ trong bộ nhớ |\n|---|---|---|\n| `Files.readAllLines` | Đọc hết trước khi trả về | Toàn bộ các dòng của file |\n| `Files.lines` | Đọc từng dòng khi cần | Không cần giữ lại toàn bộ file khi xử lý từng dòng |",
        "- `Files.lines` trả về **Stream** (luồng xử lý dữ liệu), không phải danh sách đã chứa hết nội dung.",
        "- Luôn đóng `Stream` của `Files.lines` bằng try-with-resources.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi file có thể gần bằng hoặc lớn hơn bộ nhớ, em dùng Files.lines để đọc từng dòng khi cần. Files.readAllLines nạp toàn bộ file vào bộ nhớ trước khi trả về. Với Files.lines, em xử lý từng dòng thay vì giữ lại cả file. Em đặt Stream trong try-with-resources để đóng sau khi dùng.",
      ],
      board: {
        "title": "File lớn: đọc từng dòng thay vì nạp cả file",
        "highlight": "đọc từng dòng",
        "chips": [
          "File 58 MB",
          "Heap -Xmx64m"
        ],
        "cards": [
          {
            "title": "Hai cách đọc",
            "diagram": {
              "kind": "flow",
              "steps": [
                "Mở file 58 MB",
                "Heap giới hạn 64 MB"
              ],
              "ok": [
                "Files.lines",
                "Đọc từng dòng"
              ],
              "bad": [
                "Files.readAllLines",
                "OutOfMemoryError"
              ]
            },
            "notes": [
              "Đã chạy: `readAllLines` ra `OutOfMemoryError (Java heap space)`. Mỗi dòng là một `String` nên tốn hơn kích thước file."
            ],
            "takeaway": "Nạp cả file vào RAM thì tràn heap"
          },
          {
            "title": "Đọc theo luồng",
            "diagram": {
              "kind": "pipe",
              "from": "file lớn",
              "via": "Files.lines (Stream)",
              "to": "xử lý từng dòng",
              "skipped": [
                "readAllLines"
              ],
              "skippedLabel": "Nạp cả file vào RAM"
            },
            "notes": [
              "Nhớ đóng `Stream` bằng try-with-resources."
            ],
            "code": "try (Stream<String> lines = Files.lines(path)) {\n  lines.forEach(System.out::println);\n}",
            "takeaway": "Đóng Stream của Files.lines"
          }
        ],
        "conclusion": "**Kết luận:** file có thể lớn hơn bộ nhớ thì dùng `Files.lines` và đóng nó."
      },
      predict: {
        question: "File 58 MB, heap giới hạn 64 MB (`-Xmx64m`). Gọi `Files.readAllLines(path)` thì sao?",
        options: [
          "Chạy được, vì 58 MB nhỏ hơn 64 MB",
          "`OutOfMemoryError`, vì các `String` trong RAM tốn nhiều hơn kích thước file",
          "Chạy được nhưng chậm",
          "`IOException` vì file quá lớn",
        ],
        answer: 1,
        explain: "Mỗi dòng thành một object `String`, nên tổng bộ nhớ lớn hơn số byte trên đĩa. 58 MB file đã đủ làm tràn heap 64 MB.",
      },
      widgetTitle: "File 58 MB (3 triệu dòng) với heap 64 MB",
      compare: [
        way(
          "readAllLines",
          `List<String> lines = Files.readAllLines(path);   // cả file nằm trong RAM`,
          [
            ask("File 58 MB với -Xmx64m", bad("Đã chạy: `OutOfMemoryError (Java heap space)`. Mỗi dòng là một `String` nên tốn nhiều hơn kích thước file.")),
          ],
          "Dùng bộ nhớ tỷ lệ với kích thước file.",
        ),
        way(
          "Files.lines (stream)",
          `try (Stream<String> s = Files.lines(path)) {
  long n = s.count();                    // đọc từng dòng, không giữ lại
}`,
          [
            ask("File 58 MB với -Xmx64m", ok("Đã chạy: đếm đúng **3000000** dòng trong cùng giới hạn bộ nhớ.")),
            ask("Chỉ cần vài dòng đầu", ok("Đã chạy: `limit(2)` chỉ đọc 2 dòng đầu `[line number 0, line number 1]`, không đọc cả file.")),
          ],
          "Bộ nhớ gần như cố định, không phụ thuộc kích thước file.",
        ),
      ],
      after: [
        "Với dữ liệu thật lớn, đọc theo khối bằng `BufferedReader` hoặc `FileChannel`, và ghi bằng `BufferedWriter`. Luôn nghĩ: dữ liệu có thể lớn hơn RAM không?",
        "Các class I/O chia thành hai họ, nối với nhau bằng một cầu:",
        "- **Byte stream** (`InputStream`, `OutputStream`): đọc ghi byte thô, dùng cho ảnh, file nén.",
        "- **Char stream** (`Reader`, `Writer`): đọc ghi ký tự, nên cần charset.",
        "- **`InputStreamReader`**: cầu nối, nhận byte rồi giải mã bằng charset thành ký tự.",
        "`BufferedReader` bọc ngoài một `Reader` khác (mẫu decorator): `new BufferedReader(new InputStreamReader(in, UTF_8))`. Nó đọc một khối lớn mỗi lần thay vì gọi hệ điều hành cho từng ký tự, nên nhanh hơn nhiều.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "`readAllLines` → cả file nằm trong RAM → bộ nhớ tăng theo kích thước file → `OutOfMemoryError`.",
          "`Files.lines` (trong try-with-resources) → đọc từng dòng → bộ nhớ gần như cố định.",
        ],
      },
      trap: {
        title: "Quên đóng Stream của Files.lines",
        text: "`Files.lines` giữ file mở cho tới khi stream được đóng. Không dùng try-with-resources thì rò file descriptor.",
      },
      quiz: {
        question: "Vì sao `Files.readAllLines` gây `OutOfMemoryError` với file lớn?",
        options: [
          "Vì nó nạp toàn bộ nội dung file vào bộ nhớ",
          "Vì nó đọc chậm",
          "Vì nó dùng nhiều thread",
          "Vì nó tự khoá file",
        ],
        answer: 0,
        explain: "Đã chạy: file 58 MB với heap 64 MB ném `Java heap space`, trong khi `Files.lines().count()` vẫn đếm được 3 triệu dòng.",
      },
    },
    {
      id: "bytebuffer",
      scene: "bytebuffer",
      title: "ByteBuffer và cái bẫy flip()",
      intro: [
        "**`ByteBuffer` là vùng chứa byte để đọc ghi theo khối trong NIO, cho phép tự quản lý vị trí và giới hạn dữ liệu cần xử lý.**",
        "### Ví dụ: ghi xong phải flip trước khi đọc lại",
        "```java\njava.nio.ByteBuffer wrong = java.nio.ByteBuffer.allocate(16);\nwrong.put((byte) 1).put((byte) 2).put((byte) 3);\nwrong.get(); // Đọc tại vị trí sau phần vừa ghi, không phải byte đầu.\n\njava.nio.ByteBuffer correct = java.nio.ByteBuffer.allocate(16);\ncorrect.put((byte) 1).put((byte) 2).put((byte) 3);\ncorrect.flip();\ncorrect.get(); // Đọc từ đầu phần vừa ghi.",
        "### NIO và channel là gì?",
        "- **NIO** (New I/O, cơ chế I/O trong gói `java.nio`) cho phép tự quản lý khối byte ở tầng thấp hơn.",
        "- **Channel** (kênh đọc ghi) nối tới file hay socket, đọc hoặc ghi một khối byte qua buffer.",
        "- `Files.lines` và `BufferedReader` lo việc đọc theo khối giúp ta; với NIO, ta tự quản lý buffer đó.",
        "### Ba giá trị cần phân biệt",
        "| Giá trị | Ý nghĩa |\n|---|---|\n| `position` | Vị trí hiện tại; ghi dữ liệu làm vị trí này tăng lên |\n| `limit` | Giới hạn vùng làm việc, từ `position` đến trước `limit` |\n| `capacity` | Sức chứa, ví dụ `ByteBuffer.allocate(16)` chứa 16 byte |",
        "- `flip()` đặt `limit` bằng `position` hiện tại, rồi đưa `position` về 0 để đọc lại phần vừa ghi.",
        "### Bẫy hay gặp",
        "- **Quên `flip()`**: lệnh đọc bắt đầu tại vị trí sau phần vừa ghi, không tự quay về đầu dữ liệu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ByteBuffer giữ khối byte để làm việc với channel trong NIO. Em phân biệt position là vị trí hiện tại, limit là giới hạn vùng làm việc và capacity là sức chứa. Sau khi ghi, em gọi flip() để đặt limit tại cuối phần vừa ghi và đưa position về 0. Nếu đọc ngay mà quên flip(), em đọc sai vùng dữ liệu.",
      ],
      predict: {
        question: "Buffer dung lượng 16, `put` 3 byte `1, 2, 3` rồi gọi `get()` ngay, **không** `flip()`. Kết quả là gì?",
        options: [
          "Byte `1`, byte đầu tiên đã ghi",
          "Byte `3`, byte vừa ghi",
          "Byte `0`, đọc ô chưa ghi ở vị trí 3",
          "`BufferUnderflowException`",
        ],
        answer: 2,
        explain: "Sau `put`, `position` đang là 3. `get()` đọc ngay tại `position`, tức ô chưa ghi, nên ra `0`. Không có lỗi nào báo cho bạn biết.",
      },
      widgetTitle: "Ghi 3 byte rồi đọc lại",
      compare: [
        way(
          "Quên flip()",
          `ByteBuffer buf = ByteBuffer.allocate(16);
buf.put((byte) 1).put((byte) 2).put((byte) 3);
buf.get();       // đọc ở đâu?`,
          [
            ask("Đọc ngay sau khi ghi", bad("Đã chạy: sau `put` thì `position=3, limit=16, remaining=13`. `get()` đọc ô ở vị trí 3, là ô **chưa ghi**, nên ra `0` và `position` tăng lên 4. Không lỗi gì, chỉ âm thầm đọc sai vùng: vùng `position..limit` là 13 ô trống, không phải 3 byte vừa ghi.")),
          ],
          "Buffer đang ở chế độ ghi nhưng bạn đọc.",
        ),
        way(
          "flip() trước khi đọc",
          `buf.flip();      // chuyển từ chế độ ghi sang chế độ đọc
buf.get();`,
          [
            ask("Đọc sau khi flip", ok("Đã chạy: `position=0, limit=3, remaining=3`, đọc đúng 3 byte vừa ghi.")),
            ask("Ghi tiếp sau khi đọc xong", ok("Gọi `clear()` (đưa `position` về 0 và `limit` về capacity để ghi lại từ đầu, **không xoá byte cũ** cho tới khi bị ghi đè) hoặc `compact()` (giữ phần chưa đọc) để quay về chế độ ghi. Đã chạy: `allocate(4)`, `putInt(42)`, `clear()`, rồi `getInt()` vẫn ra `42` vì byte còn nguyên.")),
          ],
          "Mỗi lần đổi chiều ghi và đọc đều cần `flip()`, `clear()` hay `compact()`.",
        ),
      ],
      after: [
        "NIO còn có `FileChannel.transferTo` để chép giữa các kênh mà không đưa dữ liệu qua bộ nhớ của ứng dụng (zero-copy ở mức hệ điều hành). Dùng khi gửi file lớn.",
      ],
      trap: {
        title: "Quên chuyển chế độ",
        text: "Hầu hết lỗi `ByteBuffer` là quên `flip()` (âm thầm đọc vùng chưa ghi, ra byte `0` hoặc dữ liệu cũ) hoặc quên `clear()` (không ghi tiếp được). Hãy nhớ: ghi xong thì flip, đọc xong thì clear.",
      },
      quiz: {
        question: "Sau khi `put` 3 byte vào buffer dung lượng 16, `flip()` làm gì?",
        options: [
          "Đặt `limit = 3` và `position = 0` để đọc lại 3 byte",
          "Xoá buffer",
          "Tăng `capacity`",
          "Đảo thứ tự byte",
        ],
        answer: 0,
        explain: "Đã chạy: trước flip `position=3, limit=16`. Sau flip `position=0, limit=3`.",
      },
    },
    {
      id: "serialization",
      scene: "serialization",
      title: "Java Serialization: transient, serialVersionUID và bảo mật",
      intro: [
        "**Java Serialization là cơ chế chuyển object thành byte để lưu xuống đĩa rồi đọc lại, với class tham gia bằng cách implement `Serializable`.**",
        "### Ví dụ: đánh dấu field không lưu và khai báo phiên bản",
        "```java\nclass Person implements java.io.Serializable {\n    private static final long serialVersionUID = 1L;\n    String name = \"An\";\n    transient String password = \"secret\";\n}",
        "- **`transient`** (không lưu field khi serialize): field được đánh dấu không đi vào dữ liệu byte.",
        "- **`serialVersionUID`** (mã phiên bản serialization của class): Java so mã trong dữ liệu đã lưu với mã của class hiện tại để kiểm tra tương thích phiên bản.",
        "### Vì sao thêm field có thể làm dữ liệu cũ không đọc được?",
        "- Nếu không khai báo `serialVersionUID`, Java tự tính từ **hash** (giá trị băm) của cấu trúc class, gồm tên, field và method.",
        "- Thêm field có thể làm giá trị tự tính đổi. Khi hai mã phiên bản khác nhau, Java từ chối đọc dữ liệu cũ.",
        "| Cách quản lý phiên bản | Khi thay đổi cấu trúc class |\n|---|---|\n| Để Java tự tính `serialVersionUID` | Giá trị có thể đổi, làm dữ liệu cũ bị từ chối |\n| Khai báo `serialVersionUID` rõ ràng | Chủ động kiểm soát mã phiên bản dùng để so sánh |",
        "### Bẫy hay gặp",
        "- **Deserialize dữ liệu không tin cậy**: deserialize (khôi phục object từ byte) có thể tạo object của class được chỉ định trong dữ liệu nếu class có trên classpath và hỗ trợ cơ chế này, không chỉ class mà ta mong đợi.",
        "- **`readObject` có thể chạy code**: khi khôi phục object, Java có thể gọi method `readObject` do class định nghĩa.",
        "- **Gadget chain** (chuỗi class bị lợi dụng): kẻ tấn công ghép các class có sẵn trong thư viện để code của chúng, gồm `readObject`, nối nhau chạy lệnh tuỳ ý.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Java Serialization chuyển object thành byte và khôi phục lại object từ dữ liệu đó. Em dùng transient cho field không muốn lưu và khai báo serialVersionUID để kiểm soát mã phiên bản. Nếu để Java tự tính mã từ cấu trúc class, thêm field có thể làm dữ liệu cũ không đọc được. Em không deserialize dữ liệu không tin cậy vì các class trên classpath có thể bị ghép thành gadget chain để chạy lệnh tuỳ ý.",
      ],
      widgetTitle: "Lưu Person rồi thêm một field",
      board: {
        "title": "Serialization: object thành byte, và những cái bẫy",
        "highlight": "những cái bẫy",
        "chips": [
          "transient",
          "serialVersionUID"
        ],
        "cards": [
          {
            "title": "Object thành byte",
            "diagram": {
              "kind": "pipe",
              "from": "Person",
              "via": "Serializable",
              "to": "byte",
              "skipped": [
                "field transient"
              ],
              "skippedLabel": "Không được lưu"
            },
            "notes": [
              "`transient` đánh dấu field không lưu, ví dụ password."
            ],
            "code": "class Person implements Serializable {\n  String name = \"An\";\n  transient String password;\n}",
            "takeaway": "Field transient không đi vào byte"
          },
          {
            "title": "serialVersionUID",
            "diagram": {
              "kind": "flow",
              "steps": [
                "Không khai báo serialVersionUID",
                "Java tự hash cấu trúc class",
                "Thêm một field"
              ],
              "ok": [
                "Hai số trùng",
                "Đọc bình thường"
              ],
              "bad": [
                "Hai số khác nhau",
                "Java từ chối đọc"
              ]
            },
            "notes": [
              "Thêm field làm hash đổi, nên dữ liệu cũ không đọc được."
            ],
            "takeaway": "Khai báo serialVersionUID để kiểm soát tương thích"
          }
        ],
        "conclusion": "**Kết luận:** luôn khai báo serialVersionUID và không đọc dữ liệu không tin cậy."
      },
      compare: [
        way(
          "Serializable mặc định",
          `class Person implements Serializable {
  String name = "An";
  transient String password = "secret";   // không được lưu
}`,
          [
            ask("Thêm một field vào class rồi đọc file cũ", bad("Đã chạy (ghi bằng class cũ, thêm field `int age` rồi đọc lại): `InvalidClassException: Person; local class incompatible: stream classdesc serialVersionUID = 3778188202762978657, local class serialVersionUID = -2587110379539063025`. Hai số khác nhau nên phiên bản cũ không đọc được.")),
            ask("Đọc dữ liệu từ nguồn không tin cậy", bad("Deserialization tạo object của bất kỳ class nào trên classpath và chạy `readObject` của chúng. Qua gadget chain, kẻ tấn công có thể chạy lệnh tuỳ ý: đây là nguồn của nhiều lỗ hổng bảo mật.")),
          ],
          "Phiên bản được tính tự động nên đổi class là hỏng dữ liệu cũ.",
        ),
        way(
          "serialVersionUID rõ ràng và bộ lọc",
          `private static final long serialVersionUID = 1L;
in.setObjectInputFilter(ObjectInputFilter.Config.createFilter("com.myapp.*;!*"));`,
          [
            ask("Thêm một field vào class rồi đọc file cũ", ok("Đã chạy: đọc được, field mới nhận giá trị mặc định. Ví dụ `name=An`.")),
            ask("Bộ lọc từ chối class không cho phép", ok("Mẫu `com.myapp.*;!*` nghĩa là: cho phép class trong gói `com.myapp`, từ chối mọi class khác. Đã chạy: `InvalidClassException: filter status: REJECTED`.")),
            ask("Field transient sau khi đọc lại", ok("Đã chạy: `password=null`. Field `transient` không được ghi ra byte nên không bị lộ.")),
          ],
          "Khai báo phiên bản rõ ràng và chỉ cho phép các class mong đợi.",
        ),
      ],
      after: [
        "Với lưu trữ và API, ưu tiên **JSON** hoặc Protobuf: rõ ràng, độc lập ngôn ngữ, không tạo object tuỳ ý. Java Serialization chủ yếu còn ở mã cũ và vài thư viện (session, cache phân tán).",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Không khai báo `serialVersionUID` → Java tự tính từ cấu trúc class → thêm một field là số đổi → dữ liệu cũ ném `InvalidClassException`.",
        ],
      },
      trap: {
        title: "Không khai báo serialVersionUID",
        text: "Sửa class (thêm field, đổi method) làm giá trị tự tính đổi theo, vì nó là một hash của cấu trúc class, và dữ liệu đã lưu không đọc lại được. Luôn khai báo `serialVersionUID` tường minh nếu dùng Serializable.",
      },
      quiz: {
        question: "Field `transient` có ý nghĩa gì khi serialize?",
        options: [
          "Field không được ghi vào byte, nên sau khi đọc lại sẽ có giá trị mặc định",
          "Field được mã hoá",
          "Field chỉ đọc",
          "Field tự cập nhật",
        ],
        answer: 0,
        explain: "Đã chạy: `password` là `transient` nên đọc lại ra `null`.",
      },
    },
    {
      id: "bang-nho",
      scene: "bang-nho",
      title: "Bảng nhớ I/O",
      intro: [
        "**Bảng nhớ I/O là nơi ôn lại câu trả lời ngắn cho từng chủ đề đọc ghi dữ liệu, giúp luyện nói khi phỏng vấn.**",
        "Bấm từng dòng để xem câu nên nói ra miệng.",
      ],
      widgetTitle: "Bảng nhớ",
      cheat: [
        { name: "try-with-resources", one: "Đóng tài nguyên, giữ lỗi gốc.", say: "Em dùng try-with-resources thay cho try/finally. Nếu cả thân và close() lỗi thì exception gốc được giữ, lỗi của close() nằm trong getSuppressed()." },
        { name: "Charset", one: "Luôn chỉ rõ UTF-8.", say: "Byte và ký tự liên hệ qua charset. Em luôn chỉ rõ StandardCharsets.UTF_8 để không phụ thuộc máy. JDK 18 trở đi mặc định UTF-8 nhưng em vẫn chỉ rõ." },
        { name: "File lớn", one: "Đọc theo luồng.", say: "Files.readAllLines nạp cả file vào RAM nên file lớn gây OutOfMemoryError. Em dùng Files.lines với try-with-resources, bộ nhớ gần như cố định." },
        { name: "ByteBuffer", one: "flip() để đổi sang chế độ đọc.", say: "Buffer có position, limit, capacity. Ghi xong phải flip() mới đọc được, đọc xong thì clear() hoặc compact() để ghi tiếp." },
        { name: "Serialization", one: "transient, serialVersionUID, bộ lọc.", say: "Em khai báo serialVersionUID tường minh, dùng transient cho dữ liệu nhạy cảm và ObjectInputFilter khi đọc dữ liệu ngoài. Với API và lưu trữ em ưu tiên JSON." },
      ],
      quiz: {
        question: "Bạn nhận dữ liệu object tuần tự hoá từ bên ngoài hệ thống. Nên làm gì?",
        options: [
          "Đọc thẳng bằng `ObjectInputStream`",
          "Tránh nếu được (dùng JSON), hoặc đặt `ObjectInputFilter` chỉ cho phép các class mong đợi",
          "Thêm `try/catch` bắt mọi lỗi",
          "Tăng kích thước heap",
        ],
        answer: 1,
        explain: "Deserialization dữ liệu không tin cậy là rủi ro bảo mật. Bộ lọc từ chối class lạ (đã chạy: `filter status: REJECTED`).",
      },
    },
  ],
  cards: [
    { q: "Vì sao try-with-resources tốt hơn try/finally?", a: "Giữ exception gốc: lỗi của close() nằm trong getSuppressed() thay vì đè mất. Tự đóng theo thứ tự ngược, code gọn hơn." },
    { q: "Charset mặc định của Java là gì?", a: "UTF-8 từ JDK 18 trên mọi hệ điều hành. Bản cũ phụ thuộc máy. Vẫn nên chỉ rõ StandardCharsets.UTF_8." },
    { q: "Vì sao 8 ký tự 'Việt Nam' chiếm 10 byte?", a: "UTF-8 dùng độ dài thay đổi: chữ có dấu như ệ cần 3 byte. Độ dài String đếm ký tự, không phải byte." },
    { q: "Files.readAllLines khác Files.lines thế nào?", a: "readAllLines nạp cả file vào RAM (file 58 MB với heap 64 MB gây OutOfMemoryError). Files.lines đọc theo luồng, nhớ đóng bằng try-with-resources." },
    { q: "flip() làm gì?", a: "Đặt limit bằng position hiện tại và position về 0, chuyển buffer từ chế độ ghi sang chế độ đọc. Đọc xong dùng clear() hoặc compact()." },
    { q: "Rủi ro của Java Serialization?", a: "Thiếu serialVersionUID thì đổi class là InvalidClassException. Đọc dữ liệu không tin cậy có thể tạo object tuỳ ý (lỗ hổng). Dùng ObjectInputFilter hoặc JSON." },
  ],
  modelAnswer:
    "Em dùng try-with-resources để đóng tài nguyên và giữ exception gốc, lỗi của close() nằm trong suppressed. Em luôn chỉ rõ UTF-8 để chữ tiếng Việt không bị vỡ. Với file lớn em dùng Files.lines trong try-with-resources thay vì readAllLines để tránh OutOfMemoryError. Với ByteBuffer em nhớ flip() trước khi đọc. Với Serialization em khai báo serialVersionUID, dùng transient cho dữ liệu nhạy cảm, và đặt ObjectInputFilter khi đọc dữ liệu ngoài, còn lưu trữ và API em ưu tiên JSON.",
};
