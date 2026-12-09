import timeline from "../timelines/oop.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Java outputs and javac messages quoted in the parts below were produced on JDK 21.
export const oop: Lesson = {
  slug: "oop",
  crumb: "OOP",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  videoDir: "/videos/oop-4-tinh-chat",
  videoVersion: "1c56c32f",
  scenes: timeline as Scene[],
  title: "OOP: 4 tính chất và các câu hỏi xoáy",
  subtitle:
    "Encapsulation, Inheritance, Polymorphism, Abstraction: hiểu bản chất thay vì học thuộc, kèm các bẫy phỏng vấn hay gặp như overloading vs overriding, interface vs abstract class và pass-by-value, rồi nâng lên mức senior với Tell Don't Ask, Liskov và Strategy.",
  openingQuiz: {
    question:
      "Người phỏng vấn hỏi: \"4 tính chất OOP là gì?\". Câu trả lời nào khiến bạn ít bị hỏi xoáy nhất?",
    options: [
      "Đọc đúng tên 4 tính chất theo thứ tự trong sách",
      "Nêu tên, giải thích mỗi tính chất giải quyết vấn đề gì, kèm một ví dụ code trong dự án",
      "Nói OOP là lập trình với class và object",
      "Liệt kê thêm SOLID cho dài",
    ],
    answer: 1,
    explain:
      "Người phỏng vấn không chấm việc thuộc tên. Họ muốn biết bạn hiểu mỗi tính chất giải quyết vấn đề gì. Khung trả lời an toàn: Là gì → Hoạt động thế nào → Ví dụ trong dự án.",
  },
  roadmap: [
    "Chặng 1: Encapsulation và Inheritance. Bảo vệ dữ liệu, và vì sao kế thừa có thể làm hỏng logic một cách âm thầm.",
    "Chặng 2: Polymorphism và Abstraction. JVM chọn method thế nào, và interface giúp code mở rộng mà không phải sửa.",
    "Chặng 3: Hai câu bẫy kinh điển. Interface vs abstract class, và Java truyền tham trị hay tham chiếu.",
    "Chặng 4: Câu hỏi senior. Tell, Don't Ask, nguyên tắc Liskov, Strategy, một hệ thống thuê xe hoàn chỉnh và bảng nhớ để nói ra miệng.",
  ],
  sections: [
  {
    id: "encapsulation",
    title: "Phần 1: Encapsulation, bảo vệ quy tắc của dữ liệu",
    scene: "enc",
    intro: [
      "**Encapsulation (đóng gói) là giấu dữ liệu trong object và chỉ cho thay đổi qua method kiểm tra quy tắc, để object luôn hợp lệ.**",
      "### Ví dụ: bảo vệ số dư tài khoản",
      "```java\nclass UnsafeAccount {\n    public long balance;\n}\n// Code bên ngoài có thể gán: account.balance = -100;",
      "```java\nclass BankAccount {\n    private long balance;\n\n    public void deposit(long amount) {\n        if (amount <= 0) throw new IllegalArgumentException();\n        balance = Math.addExact(balance, amount);\n    }\n\n    public void withdraw(long amount) {\n        if (amount <= 0 || amount > balance)\n            throw new IllegalArgumentException();\n        balance -= amount;\n    }\n}",
      "- Field `public` cho phép bất kỳ code nào gán số dư âm.",
      "- Field `private` chỉ đổi qua `deposit()` và `withdraw()`: quy tắc số dư không âm nằm ở một chỗ, không phải giấu dữ liệu cho đẹp.",
      "Thử cả hai chế độ bên dưới để thấy quy tắc có thể bị phá thế nào.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Encapsulation là đóng gói dữ liệu và bảo vệ quy tắc của object. Em để balance là private và chỉ cho thay đổi qua deposit hoặc withdraw có kiểm tra. Nhờ vậy, quy tắc số dư không âm được giữ ở một chỗ thay vì phụ thuộc mọi nơi gọi.",
    ],
    widget: "bank",
    widgetTitle: "Thử nghiệm: public field vs private + method",
    after: [
      "Bẫy hay gặp: nhiều người nghĩ đóng gói là sinh getter/setter cho mọi field. Một `setBalance()` public cũng phá quy tắc y như field public. Chỉ mở ra những hành động có ý nghĩa nghiệp vụ.",
    ],
    trap: {
      title: "Setter cho mọi field không phải đóng gói",
      text: "Field private nhưng có `setBalance()` public thì ai cũng gán được số dư âm. Chỉ mở hành động có ý nghĩa nghiệp vụ như `deposit()` và `withdraw()`.",
    },
    quiz: {
      question: "Class có field private nhưng có setter public cho mọi field. Nó đã được đóng gói tốt chưa?",
      options: [
        "Rồi, vì field đã private",
        "Chưa, vì setter cho phép gán bất kỳ giá trị nào, quy tắc vẫn có thể bị phá",
        "Rồi, vì Java bắt buộc phải có setter",
        "Chưa, vì phải dùng protected thay cho private",
      ],
      answer: 1,
      explain:
        "Đóng gói là bảo vệ quy tắc (invariant). Setter không kiểm tra gì thì chẳng khác field public. Hãy mở hành động nghiệp vụ như deposit/withdraw, mỗi hành động tự kiểm tra.",
    },
    parts: [
      {
        id: "access-modifiers",
        title: "Bốn mức truy cập, và bẫy protected khác package",
        intro: [
          "**Access modifier (mức truy cập) quy định code nào được dùng class hoặc thành viên, giúp bảo vệ dữ liệu như `private balance`.**",
          "### Ví dụ: protected qua kế thừa",
          "```java\n// a/Base.java\npackage a;\npublic class Base { protected int value = 1; }",
          "```java\n// b/Sub.java\npackage b;\nimport a.Base;\npublic class Sub extends Base {\n    int read() { return this.value; }\n    // int readOther(Base other) { return other.value; } // không hợp lệ\n}",
          "### Bốn mức truy cập",
          "Mỗi mức sau mở rộng hơn mức trước. Đây là bảng thường gặp trong phỏng vấn junior.",
          "| Mức | Code được truy cập |\n|---|---|\n| `private` | Trong chính class |\n| default, hay package-private (không ghi modifier) | Thêm mọi class cùng package |\n| `protected` | Thêm class con ở package khác, nhưng chỉ qua kế thừa |\n| `public` | Mọi nơi |",
          "- Class cấp cao nhất, không lồng trong class khác, chỉ được `public` hoặc default.",
          "### Bẫy hay gặp",
          "- **Class con khác package không được đọc qua tham chiếu kiểu cha.** `Sub` ở package `b` đọc được `this.value`, nhưng không được đọc `other.value` khi `other` có kiểu `Base` ở package `a`.",
        ],
        predict: {
          question: "`Sub` (package `b`) extends `Base` (package `a`), `value` là `protected`. Trong `Sub`, viết `other.value` với `other` có kiểu `Base` thì sao?",
          options: [
            "Compile được, vì Sub là class con của Base",
            "Lỗi biên dịch: chỉ đọc được `value` qua chính `Sub` (như `this.value`), không qua một tham chiếu kiểu `Base`",
            "Compile được nhưng ném exception lúc chạy",
            "Lỗi biên dịch, vì protected chỉ dùng được trong cùng class",
          ],
          answer: 1,
          explain: "Ở package khác, `protected` chỉ mở cho phần `Base` nằm bên trong object `Sub`. Một object `Base` bất kỳ thì không. javac báo `value has protected access in Base`.",
        },
        widgetTitle: "Cùng đọc field của Base, từ hai chỗ khác nhau",
        compare: [
          way(
            "Class cùng package a",
            `package a;
public class Base { protected int value = 1; int pkg = 2; }

package a;
public class Neighbor {
  int read(Base other) { return other.value + other.pkg; }
}`,
            [
              ask("Đọc `other.value` (protected)", ok("Đã chạy `javac`: compile được. Cùng package thì `protected` mở như default.")),
              ask("Đọc `other.pkg` (default)", ok("Compile được, vì `Neighbor` cùng package `a`.")),
            ],
            "Cùng package: default và protected đều mở.",
          ),
          way(
            "Class con ở package b",
            `package b;
import a.Base;
public class Sub extends Base {
  int ok()             { return value; }        // qua chính this
  int viaOther(Base o) { return o.value; }      // qua tham chiếu kiểu Base
  int viaPkg()         { return pkg; }          // field default
}`,
            [
              ask("`value` qua chính `this`", ok("Compile được: đây đúng là quyền của class con.")),
              ask("`o.value` với `o` kiểu `Base`", bad("Đã chạy `javac`: `value has protected access in Base`.")),
              ask("`pkg` (default)", bad("Đã chạy `javac`: `pkg is not public in Base; cannot be accessed from outside package`. Kế thừa không mở được field default từ package khác.")),
            ],
            "Khác package: protected chỉ mở qua kế thừa, default thì đóng hẳn.",
          ),
        ],
        takeaway: {
          lines: [
            "`private` < default (cùng package) < `protected` (thêm class con, qua kế thừa) < `public`.",
            "Ở package khác, class con đọc `protected` qua `this`, không qua một object kiểu cha.",
          ],
        },
        quiz: {
          question: "Field không ghi access modifier nào (default). Ai đọc được nó?",
          options: [
            "Chỉ chính class đó",
            "Mọi class cùng package, kể cả không kế thừa; class con ở package khác thì không",
            "Mọi class con ở bất kỳ package nào",
            "Mọi nơi, giống public",
          ],
          answer: 1,
          explain: "Default là package-private: mở cho cả package, đóng với bên ngoài, kể cả class con. Đã chạy `javac`: `Sub` ở package khác đọc `pkg` bị báo `pkg is not public in Base`.",
        },
      },
      {
        id: "inner-classes",
        title: "Inner, nested và anonymous class: tham chiếu ngầm tới outer",
        intro: [
          "**Nested class (class lồng nhau) đặt class phụ bên trong class nó phục vụ, như `Node` của danh sách, nhưng cần phân biệt loại nào giữ object bên ngoài.**",
          "### Ví dụ: inner cần outer, static nested thì không",
          "```java\nclass Outer {\n    int value = 1;\n    class Inner { int read() { return Outer.this.value; } }\n    static class Nested {}\n}\n// Trong method instance hoặc static:\n// Outer outer = new Outer();\n// Outer.Inner inner = outer.new Inner();\n// Outer.Nested nested = new Outer.Nested();",
          "**Outer** là class bên ngoài. **Memory leak** (rò rỉ bộ nhớ) xảy ra khi object không còn cần dùng nhưng vẫn bị giữ nên không được dọn.",
          "### Bốn loại class lồng nhau",
          "| Loại | Khai báo và cách dùng |\n|---|---|\n| Static nested class | `static class Nested`, chỉ thuộc namespace (không gian tên) của outer, không giữ object outer; tạo bằng `new Outer.Nested()` |\n| Inner class, không static | Gắn với một object outer cụ thể; tạo bằng `outer.new Inner()` |\n| Local class | Khai báo trong thân method |\n| Anonymous class (class không tên) | Khai báo và tạo tại chỗ, như `new Comparator<String>() { ... }` |",
          "- `Comparator` là interface so sánh hai phần tử khi sắp xếp. `<String>` là generics (kiểu tham số), sẽ học ở phần sau.",
          "- Anonymous class dùng được biến local **effectively final** (không bị gán lại sau lần gán đầu) của method chứa nó.",
          "### Local class: khai báo trong method",
          "```java\nvoid useLocal() {\n    class Node { int value = 1; }\n    Node node = new Node();\n}",
          "### Anonymous class: khai báo ngay khi tạo",
          "```java\njava.util.Comparator<String> byLength = new java.util.Comparator<String>() {\n    public int compare(String a, String b) {\n        return Integer.compare(a.length(), b.length());\n    }\n};",
          "### Tham chiếu ngầm tới outer",
          "- Inner, local và anonymous class trong method instance có thể giữ field ẩn `this$0` trỏ về outer để truy cập `Outer.this.field`.",
          "- Khi tham chiếu này tồn tại, object inner còn sống thì outer không được **GC** (bộ phận tự thu hồi object không còn ai tham chiếu). Xem bài JVM để tìm hiểu GC.",
          "### Bẫy hay gặp",
          "- **Method static không có object outer.** Gọi `new Inner()` tại đó không hợp lệ; cần `outer.new Inner()`.",
          "Đã chạy thử: `javac` báo `non-static variable this cannot be referenced from a static context` khi gọi `new Inner()` trong method static.",
          "- **Không phải inner nào cũng có `this$0`.** JDK 21 có thể bỏ field này nếu inner không dùng outer; khi dùng outer, tham chiếu ngầm vẫn giữ outer sống.",
        ],
        predict: {
          question: "`Outer` giữ mảng 1 KB. Một object `Inner` (non-static, có dùng field của `Outer`) được cất trong một cache. Tất cả tham chiếu trực tiếp tới `Outer` đã được bỏ. `Outer` có bị GC không?",
          options: [
            "Có, vì không ai trỏ trực tiếp tới nó",
            "Không, vì `Inner` giữ tham chiếu ẩn `this$0` tới `Outer`",
            "Có, vì `System.gc()` luôn thu hồi object không dùng",
            "Tuỳ chọn thuật toán GC",
          ],
          answer: 1,
          explain: "`Inner` còn sống, `this$0` của nó trỏ tới `Outer`, nên `Outer` vẫn reachable (còn lần theo tham chiếu tới được) từ cache.",
        },
        widgetTitle: "Inner class giữ outer, static nested thì không",
        compare: [
          way(
            "Inner class (không static)",
            `class Outer {
        byte[] big = new byte[1024];
        class In { int size() { return big.length; } }
      }
      Outer o = new Outer();
      Outer.In in = o.new In();`,
            [
              ask("Xem field của `In` bằng reflection", bad("Đã chạy: có một field `Outer this$0`. Đó là tham chiếu ẩn tới object outer.")),
              ask("Bỏ `o`, chỉ giữ `in`, gọi `System.gc()`", bad("Đã chạy: `WeakReference` (tham chiếu yếu, không giữ object sống, dùng để kiểm tra object đã bị thu hồi chưa) tới outer vẫn còn, outer chưa bị thu hồi. Bỏ nốt `in` rồi GC thì outer mới bị thu hồi.")),
              ask("Anonymous class tạo trong method instance và dùng `big`", bad("Đã chạy: cũng có field `this$0`.")),
            ],
            "Chỉ cần giữ object inner là giữ luôn cả outer.",
          ),
          way(
            "Static nested class",
            `class Outer {
        static class Nested { }
      }
      new Outer.Nested();`,
            [
              ask("Xem field của `Nested` bằng reflection", ok("Đã chạy: 0 field. Không có tham chiếu tới outer, và không cần object outer để tạo.")),
              ask("Anonymous class tạo trong method **static**", ok("Đã chạy: 0 field, vì không có `this` của outer để giữ.")),
            ],
            "Không cần outer thì dùng `static` nested: không rò rỉ outer.",
          ),
        ],
        after: [
          "Ví dụ rò rỉ thật: một listener là anonymous class tạo bên trong một `Controller`, được đăng ký vào một danh sách `static`. Listener còn trong danh sách thì cả object bên ngoài (kèm mọi thứ nó giữ) không bao giờ được giải phóng. Nếu inner không cần outer thì khai báo `static`, hoặc dùng lambda không dùng `this`.",
          "Chi tiết nhỏ: đã chạy trên JDK 21, một inner class **không dùng** gì của outer thì javac không tạo field `this$0` (class `Unused` có 0 field). Nhưng đừng dựa vào đó: chỉ cần sau này thêm một lời gọi tới outer là tham chiếu quay lại.",
        ],
        takeaway: {
          lines: [
            "Inner, local, anonymous class (trong method instance) giữ tham chiếu ẩn `this$0` tới outer; static nested thì không.",
            "Class lồng nhau không cần outer thì khai báo `static`.",
          ],
        },
        quiz: {
          question: "Vì sao `new In()` trong method `static main` của `Outer` không biên dịch được khi `In` là inner class không static?",
          options: [
            "Vì `In` là private",
            "Vì object `In` cần gắn với một object `Outer`, mà method static không có `this`; phải viết `outer.new In()`",
            "Vì class lồng nhau không được tạo trong `main`",
            "Vì `In` thiếu constructor",
          ],
          answer: 1,
          explain: "Inner class mang tham chiếu ẩn tới một object outer cụ thể. Đã chạy `javac`: `non-static variable this cannot be referenced from a static context`.",
        },
      },
    ],
  },
  {
    id: "inheritance-basics",
    title: "Phần 2: Inheritance, kế thừa là gì",
    scene: "ibas",
    intro: [
      "**Inheritance (kế thừa) cho class con dùng lại hành vi của class cha và bổ sung hoặc thay đổi phần riêng khi có quan hệ is-a (là một).**",
      "### Ví dụ: Dog dùng lại eat của Animal",
      "```java\nclass Animal {\n    void eat() {} // ăn\n    void speak() { System.out.println(\"...\"); }\n}\nclass Dog extends Animal {\n    void bark() {} // sủa\n    @Override void speak() {\n        super.speak();\n        System.out.println(\"Gâu\");\n    }\n}",
      "- `Animal` (động vật) là class cha, `Dog` (chó) là class con. `extends` giúp `Dog` dùng lại `eat()` mà không chép code, rồi thêm `bark()`.",
      "- **Override** (viết đè) thay hành vi method của cha. `@Override` nhờ compiler (trình biên dịch) kiểm tra để tránh viết sai tên method.",
      "- **`super`** (truy cập phần của class cha): `super.speak()` gọi bản của cha trước khi phần riêng của `Dog` chạy.",
      "Đã chạy thử: trên JDK 21, `new Dog().speak()` in ba chấm trước, rồi tới `Gâu`.",
      "### Chọn is-a hay has-a",
      "| Quan hệ | Cách viết | Lý do |\n|---|---|---|\n| Dog là một Animal, is-a | `class Dog extends Animal` | Kế thừa hợp lý |\n| Car có một Engine, has-a | `class Car { Engine engine; }` | Giữ Engine trong field, không kế thừa |",
      "Quy tắc phân biệt này sẽ dùng tiếp khi xét cái giá của kế thừa.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Inheritance cho class con dùng lại hành vi của class cha khi có quan hệ is-a. Ví dụ Dog extends Animal dùng lại eat và có thể override speak. Em dùng super để gọi bản của cha, còn quan hệ Car có Engine thì giữ Engine trong field thay vì kế thừa.",
    ],
    widget: "inherit-basics",
    widgetTitle: "Gọi method và xem code của ai chạy",
    trap: {
      title: "Kế thừa chỉ vì muốn dùng lại code",
      text: "Hỏi trước: \"A có phải là một B không?\". `Car` không phải là một `Engine`, `Car` có một `Engine`, nên giữ trong field thay vì `extends`.",
    },
    quiz: {
      question: "Class `Cat extends Animal` không viết thêm gì trong thân class. Gọi `new Cat().eat()` thì sao?",
      options: [
        "Lỗi biên dịch, vì Cat chưa tự viết eat()",
        "Chạy được, dùng eat() mà Cat thừa hưởng từ Animal",
        "Chạy được nhưng không in gì, vì Cat chưa có eat()",
        "Chạy được, nhưng phải viết @Override trước",
      ],
      answer: 1,
      explain: "Class con thừa hưởng mọi method của class cha. Chỉ cần viết lại (override) khi muốn làm khác cha.",
    },
    parts: [
      {
        id: "static-init",
        title: "static và thứ tự khởi tạo: cha hay con chạy trước?",
        intro: [
          "**`static` là thành viên thuộc class thay vì từng object, để dùng chung dữ liệu hoặc hành vi không cần `this`.**",
          "### Ví dụ: field chung và field riêng",
          "```java\nclass Counter {\n    static int total;\n    int mine;\n    static {} // chạy một lần khi class được khởi tạo\n    {}        // chạy mỗi lần new, trước thân constructor\n    Counter() { total++; mine++; }\n}",
          "| Thành phần | Thuộc về | Cách dùng hoặc thời điểm chạy |\n|---|---|---|\n| Field static | Class, một bản dùng chung mọi object | `Counter.total` |\n| Method static | Class, không có `this` | Gọi bằng tên class |\n| Khối `static {}` | Class | Chạy một lần khi class được khởi tạo, lúc lần đầu dùng tới cần khởi tạo class |\n| Khối instance `{}` | Từng object | Mỗi lần `new`, ngay trước thân constructor |",
          "### Method static: gọi qua tên class",
          "```java\nclass CounterView {\n    static int total;\n    static int count() { return total; }\n}\n// Gọi CounterView.count(), không cần tạo object.",
          "- Method static không đọc trực tiếp được field instance vì không có `this`. `main` là static để JVM gọi khi chưa có object nào.",
          "Đã chạy thử: `javac` báo `non-static variable mine cannot be referenced from a static context` khi method static đọc trực tiếp `mine`.",
          "### Thứ tự khi tạo object con",
          "Ta đã biết `new Dog()` dùng được hành vi của `Animal`. Đọc code bên dưới rồi đoán phần khởi tạo cha và con chạy theo thứ tự nào, kể cả lần `new` tiếp theo.",
        ],
        predict: {
          question: "`Child extends Parent`, mỗi class có khối `static`, khối instance và constructor. Gọi `new Child()` **hai lần**. Dòng `Parent static` in mấy lần, và in trước hay sau `Child static`?",
          options: [
            "Hai lần, sau Child static",
            "Một lần, trước Child static",
            "Hai lần, trước Child static",
            "Không in, vì chỉ tạo Child",
          ],
          answer: 1,
          explain: "Khởi tạo class con đòi khởi tạo class cha trước, và khối static chỉ chạy một lần cho mỗi class. Lần `new` thứ hai chỉ còn khối instance và constructor.",
        },
        widgetTitle: "Chạy thử: thứ tự khởi tạo và field static",
        compare: [
          way(
            "Thứ tự khởi tạo",
            `class Parent {
  static { print("1. Parent static"); }
  { print("3. Parent instance block"); }
  Parent() { print("4. Parent constructor"); }
}
class Child extends Parent {
  static { print("2. Child static"); }
  { print("5. Child instance block"); }
  Child() { print("6. Child constructor"); }
}
new Child(); new Child();`,
            [
              ask("Lần `new Child()` đầu tiên", ok("Đã chạy: in đúng 1, 2, 3, 4, 5, 6. Static của cha, static của con, rồi cả phần instance của cha xong mới tới phần của con.")),
              ask("Lần `new Child()` thứ hai", ok("Đã chạy: chỉ in 3, 4, 5, 6. Hai khối static không chạy lại.")),
            ],
            "Static cha → static con (một lần) → khối instance và constructor của cha → của con (mỗi lần new).",
          ),
          way(
            "Field static và field instance",
            `class Counter {
  static int total;   // một bản cho cả class
  int mine;           // mỗi object một bản
  Counter() { total++; mine++; }
}
new Counter(); new Counter(); Counter c = new Counter();`,
            [
              ask("Sau ba lần `new`, `Counter.total` và `c.mine` là bao nhiêu?", ok("Đã chạy: `total=3 c.mine=1`. Ba object cùng tăng một biến `total`, còn mỗi object có `mine` riêng.")),
              ask("Thêm `static void show() { print(mine); }`", bad("Đã chạy `javac`: `non-static variable mine cannot be referenced from a static context`. Method static không biết đang nói về object nào.")),
            ],
            "Static là của class: dùng chung, sống suốt đời class, và không có `this`.",
          ),
        ],
        after: [
          "Vì sao cha trước con? Constructor của con luôn gọi `super(...)` (hoặc `this(...)`) ở dòng đầu; không viết thì compiler tự thêm `super()`, nên phần của cha phải sẵn sàng trước khi con dùng tới.",
          "Field static sống suốt đời ứng dụng, nên một `static List` chỉ thêm mà không xoá là nguồn memory leak kinh điển (bài JVM, Phần 7). Nếu khối static ném exception, class đó hỏng luôn: lần dùng đầu ném `ExceptionInInitializerError` (lỗi bọc exception xảy ra trong khối static), các lần sau ném `NoClassDefFoundError` (JVM nhớ class này đã khởi tạo hỏng nên từ chối dùng lại). Chi tiết về nạp class ở bài `java-runtime` (ClassLoader, JIT, AQS và StampedLock).",
        ],
        takeaway: {
          title: "Chuỗi nhân quả cần nhớ",
          lines: [
            "Static cha → static con (chỉ một lần) → khối instance cha → constructor cha → khối instance con → constructor con.",
          ],
        },
        quiz: {
          question: "Vì sao trong method static không đọc được field instance?",
          options: [
            "Vì field instance luôn là private",
            "Vì method static thuộc về class, không có `this`, nên không biết đang nói về object nào",
            "Vì JVM chưa nạp class",
            "Vì method static chạy trên thread khác",
          ],
          answer: 1,
          explain: "Mỗi object có bản field instance riêng, còn method static được gọi qua tên class. javac báo `non-static variable ... cannot be referenced from a static context`.",
        },
      },
      {
        id: "constructor-rules",
        title: "Constructor: this(), super() và thứ tự chạy",
        intro: [
          "**Constructor (hàm khởi tạo) thiết lập object mới; chuỗi `this(...)` và `super(...)` giúp dùng chung code và khởi tạo phần cha trước phần con.**",
          "### Ví dụ: cha không có constructor không tham số",
          "```java\nclass P { P(int x) {} }\n// class C extends P {} // không hợp lệ: constructor ngầm gọi super()\nclass C extends P {\n    C() { this(5); }\n    C(int x) { super(x); }\n}",
          "Đã chạy thử: với `class C extends P {}` không khai báo constructor, `javac` báo `constructor P in class P cannot be applied to given types; required: int`.",
          "### Quy tắc constructor trong Java 21",
          "- Không viết constructor nào thì compiler thêm constructor mặc định không tham số. Viết dù một constructor có tham số thì compiler không thêm bản mặc định nữa.",
          "Đã chạy thử: khi `U` chỉ có constructor có tham số, `new U()` báo `constructor U in class U cannot be applied to given types`.",
          "- Lệnh đầu phải gọi `this(...)` hoặc `super(...)`. Không viết thì compiler chèn `super()`; cha không có constructor không tham số thì lỗi.",
          "- `this(...)` gọi constructor khác cùng class, gọi là **constructor chaining** (nối chuỗi khởi tạo), tránh chép code khởi tạo.",
          "- `super(...)` gọi constructor cha. Phần cha chạy xong trước phần con.",
          "- Constructor không được kế thừa và không có kiểu trả về. Đây là nhóm quy tắc thường được hỏi khởi động buổi phỏng vấn.",
          "### Bẫy hay gặp",
          "- **Không đặt cả `this(...)` và `super(...)` trong cùng constructor.** Cả hai đều đòi vị trí đầu, cũng không được đặt sau lệnh khác.",
          "Đã chạy thử: đặt `super(...)` sau lệnh khác khiến `javac` báo `call to super must be first statement in constructor`.",
        ],
        predict: {
          question: "`Child()` gọi `this(5)`. `Child(int x)` gọi `super(x * 2)`. `Base(int x)` in `Base(x)`. Gọi `new Child()` thì dòng đầu tiên in ra là gì?",
          options: ["Child()", "Child(5)", "Base(10)", "Base(5)"],
          answer: 2,
          explain: "`this(5)` nhảy sang `Child(int)`, nơi `super(10)` chạy đầu tiên, nên `Base(10)` in trước. Thân `Child(int)` rồi mới tới thân `Child()`.",
        },
        widgetTitle: "Chạy thử chuỗi constructor, và bẫy gọi method của con từ constructor cha",
        compare: [
          way(
            "Constructor chaining",
            `class Base { Base(int x) { print("Base(" + x + ")"); } }
      class Child extends Base {
        Child()      { this(5);      print("Child()"); }
        Child(int x) { super(x * 2); print("Child(" + x + ")"); }
      }`,
            [
              ask("`new Child()`", ok("Đã chạy: in `Base(10)`, `Child(5)`, `Child()`. `this(5)` nhảy sang `Child(int)`, nó gọi `super(10)` nên cha chạy trước hết, rồi tới thân `Child(int)`, cuối cùng mới tới thân `Child()`.")),
              ask("`new Child(7)`", ok("Đã chạy: in `Base(14)`, `Child(7)`. Không qua `Child()`.")),
              ask("Cha chỉ có `Base(int)`, con không viết constructor nào", bad("Đã chạy `javac`: `constructor P in class P cannot be applied to given types; required: int`. Compiler chèn `super()` mà cha không có constructor không tham số.")),
            ],
            "Mọi đường đi đều kết thúc ở một lời gọi `super(...)`, và cha luôn xong trước.",
          ),
          way(
            "Gọi method bị override trong constructor cha",
            `class Base { Base() { init(); } void init() {} }
      class Kid extends Base {
        String name = "kid";
        @Override void init() { print("name=" + name); }
      }
      new Kid();`,
            [
              ask("`new Kid()`", bad("Đã chạy: in `name=null`. Constructor của cha chạy trước khi field của con được gán `\"kid\"`, nên `init()` của con chạy khi object con chưa khởi tạo xong.")),
            ],
            "Đừng gọi method có thể bị override trong constructor: object con chưa sẵn sàng.",
          ),
        ],
        takeaway: {
          lines: [
            "Viết constructor có tham số thì constructor mặc định mất. Dòng đầu của constructor là `this(...)` hoặc `super(...)`, không viết thì compiler thêm `super()`.",
            "Cha luôn xong trước con, nên constructor cha không nên gọi method mà con có thể override.",
          ],
        },
        quiz: {
          question: "`class A { A(String s) {} }`, rồi `class B extends A { }`. Điều gì xảy ra?",
          options: [
            "Chạy bình thường, `B` có constructor mặc định gọi `A(\"\")`",
            "Lỗi biên dịch: constructor mặc định của `B` gọi `super()` mà `A` không có constructor không tham số",
            "Chạy được nhưng `new B()` ném exception lúc chạy",
            "Lỗi biên dịch vì `B` bắt buộc phải khai báo constructor rồi mới kế thừa được",
          ],
          answer: 1,
          explain: "Compiler thêm cho `B` một constructor mặc định có `super()` ở dòng đầu. `A` không có `A()` nên lỗi lúc biên dịch.",
        },
      },
    ],
  },
  {
    id: "inheritance",
    title: "Phần 3: Cái giá của kế thừa, và vì sao nên chọn composition",
    scene: "inh",
    intro: [
      "**Kế thừa tái sử dụng code nhưng khiến class con phụ thuộc cách class cha làm việc bên trong, nên cần cân nhắc trước khi dùng.**",
      "### Ví dụ: HashSet đếm lượt thêm phần tử",
      "```java\nclass InstrumentedHashSet<E> extends java.util.HashSet<E> {\n    int addCount;\n    @Override public boolean add(E value) {\n        addCount++;\n        return super.add(value);\n    }\n    @Override public boolean addAll(java.util.Collection<? extends E> values) {\n        addCount += values.size();\n        return super.addAll(values);\n    }\n}",
      "- Ví dụ kinh điển trong sách Effective Java: muốn đếm lượt thêm, ta override cả `add()` và `addAll()` để tăng `addCount`.",
      "- Gọi `addAll()` với 3 phần tử thì mong đếm 3. Đọc code và bấm từng bước bên dưới để xem kết quả thật.",
      "- `HashSet.addAll()` gọi lại `add()` đã bị override, nên mỗi phần tử bị đếm hai lần.",
      "### Sửa: composition, giữ HashSet trong field",
      "```java\nclass CountingSet<E> {\n    private final java.util.Set<E> values = new java.util.HashSet<>();\n    private int addCount;\n    boolean add(E value) {\n        addCount++;\n        return values.add(value);\n    }\n    boolean addAll(java.util.Collection<? extends E> items) {\n        addCount += items.size();\n        return values.addAll(items);\n    }\n}",
      "| Cách dùng lại code | Phụ thuộc | Thay hành vi |\n|---|---|---|\n| Kế thừa | Cả cách cha gọi method bên trong | Chốt quan hệ class lúc compile |\n| Composition (ghép object trong field) | Hợp đồng của object được giữ | Có thể truyền object khác qua constructor hoặc setter lúc chạy |",
      "Set bên trong không gọi ngược `add()` của lớp bọc nên không đếm lặp. Trong Spring, inject dependency cũng là composition.",
      "### Bẫy hay gặp",
      "- **Chi tiết bên trong class cha không phải lời hứa với class con.** Tác giả có thể thay đổi cách làm bất kỳ lúc nào, khiến logic class con bị ảnh hưởng.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Kế thừa khiến class con phụ thuộc cả cách class cha làm việc bên trong. Với InstrumentedHashSet, override cả add và addAll có thể đếm lặp vì addAll gọi lại add. Em ưu tiên composition, tức giữ object trong field để nhờ nó làm việc, và chỉ kế thừa khi quan hệ is-a phù hợp.",
    ],
    predict: {
      question: "`InstrumentedHashSet` viết đè cả `add()` lẫn `addAll()` để cộng vào `addCount`. Gọi `addAll` với 3 phần tử thì `addCount` là bao nhiêu?",
      options: ["3", "6", "0", "Lỗi biên dịch"],
      answer: 1,
      explain: "`HashSet.addAll()` của cha gọi `add()` cho từng phần tử, mà `add()` đã bị viết đè, nên mỗi phần tử được đếm hai lần: 3 + 3 = 6.",
    },
    widget: "inherit",
    widgetTitle: "Chạy từng bước: addAll(\"a\", \"b\", \"c\")",
    after: [
      "Kết quả là **6**, không phải 3. Lý do: `HashSet.addAll()` của class cha, bên trong, gọi `add()` cho từng phần tử. Nhưng `add()` đã bị bạn viết đè, nên Java chạy bản của bạn và cộng thêm 1 lần nữa. Tổng cộng 3 (từ `addAll`) cộng 3 (từ ba lần `add`) là 6. Class cha không hề ghi ở đâu rằng `addAll` gọi `add`, nên bạn không thể biết trước.",
      "**Composition** (ghép) tránh được chuyện này: thay vì `extends HashSet`, class của bạn **giữ một `HashSet` trong field** rồi chỉ nhờ nó làm việc. Set bên trong không biết gì về class của bạn, nên không gọi ngược lại `add()` của bạn, và kết quả đúng 3. Quy tắc nhớ: **có thể coi \"là một\" thì mới kế thừa, còn lại thì giữ trong field**. Trong Spring, inject dependency chính là composition.",
      "Thêm một lợi ích: kế thừa bị **chốt cứng lúc compile** (class con luôn là `extends HashSet`), còn composition **đổi được lúc chạy**: truyền vào một object khác qua constructor hay setter là hành vi đổi theo, không cần viết class mới.",
    ],
    takeaway: {
      title: "Chuỗi nhân quả cần nhớ",
      lines: [
        "Viết đè `add()` → `addAll()` của cha gọi lại `add()` của bạn → mỗi phần tử bị đếm hai lần.",
        "Có thể coi \"là một\" thì mới kế thừa, còn lại thì giữ trong field (composition).",
      ],
    },
    trap: {
      title: "Class con phụ thuộc cả cách làm bên trong của class cha",
      text: "Class cha có thể đổi cách hiện thực bất cứ lúc nào mà không báo, như `HashSet.addAll()` gọi lại `add()`. Muốn tái sử dụng thì giữ một đối tượng trong field (composition).",
    },
    quiz: {
      question: "Vì sao InstrumentedHashSet đếm ra 6 thay vì 3?",
      options: [
        "Vì HashSet cho phép phần tử trùng",
        "Vì addAll() của lớp cha gọi lại add() đã bị override, nên mỗi phần tử bị đếm thêm một lần",
        "Vì List.of tạo ra 6 phần tử",
        "Vì addCount không được khai báo volatile",
      ],
      answer: 1,
      explain:
        "Class con phụ thuộc vào chi tiết hiện thực của class cha (addAll gọi add). Đó là lý do nên ưu tiên composition over inheritance.",
    },
  },
  {
    id: "polymorphism-basics",
    title: "Phần 4: Polymorphism, một lời gọi, nhiều cách chạy",
    scene: "pbas",
    intro: [
      "**Polymorphism (đa hình) cho cùng lời gọi method có hành vi khác nhau theo object thật, giúp thêm loại mới mà không sửa code gọi chung.**",
      "### Ví dụ: kiểu biến là Animal, object thật là Dog",
      "```java\nclass Animal { void speak() {} }\nclass Dog extends Animal {\n    @Override void speak() { System.out.println(\"Gâu\"); }\n}\nclass Cat extends Animal {\n    @Override void speak() { System.out.println(\"Meo\"); }\n}\nclass Zoo {\n    void speakAll() {\n        Animal a = new Dog();\n        a.speak();\n        for (Animal animal : java.util.List.of(new Dog(), new Cat())) {\n            animal.speak();\n        }\n    }\n}",
      "| Khái niệm | Trong `Animal a = new Dog()` | Vai trò |\n|---|---|---|\n| Kiểu khai báo, tức kiểu của biến | `Animal` | Kiểu dùng để viết code gọi chung |\n| Object thật bên dưới | `Dog` | Quyết định bản method override chạy |",
      "- Gọi `a.speak()` chạy bản của `Dog`, không phải bản của kiểu biến `Animal`. Đây là cơ chế overriding: con viết đè method cha.",
      "- Danh sách kiểu `Animal` cho phép một vòng `for` gọi `speak()` để mỗi con tự kêu. Thêm `Bird` mới không phải sửa vòng lặp.",
      "- Trong Spring, inject interface (nhận dependency, tức đối tượng phụ thuộc, qua hợp đồng) rồi gọi implementation (class hiện thực) thật cũng dùng cơ chế này.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Polymorphism là cùng lời gọi nhưng hành vi khác nhau theo object thật. Với Animal a = new Dog(), gọi speak chạy bản override của Dog. Em dùng kiểu chung để gom các implementation và thêm loại mới mà không sửa vòng lặp gọi method.",
    ],
    widget: "poly-basics",
    widgetTitle: "Thêm con vật và chạy vòng lặp",
    quiz: {
      question: "Có `Animal a = new Cat(); a.speak();` và cả hai class đều có `speak()`. Chạy `speak()` của class nào?",
      options: [
        "Của Animal, vì biến a có kiểu khai báo là Animal",
        "Của Cat, vì Java chạy method của object thật lúc chạy chương trình",
        "Của cả hai class, theo thứ tự cha rồi con",
        "Lỗi biên dịch, vì Cat không thể gán vào biến Animal",
      ],
      answer: 1,
      explain: "Gán Cat vào biến Animal là hợp lệ vì Cat là một Animal. Khi gọi method được viết đè, Java nhìn object thật (Cat).",
    },
  },
  {
    id: "override-vs-overload",
    title: "Phần 5: Overriding và Overloading, khác nhau thế nào",
    scene: "ovo",
    intro: [
      "**Overriding (ghi đè) thay hành vi method cha, còn overloading (nạp chồng) thêm method cùng tên nhưng khác tham số để nhận các kiểu lời gọi khác nhau.**",
      "### Ví dụ: ghi đè và nạp chồng",
      "```java\nclass Animal {\n    void speak() { System.out.println(\"Animal: ...\"); }\n}\nclass Dog extends Animal {\n    @Override void speak() { System.out.println(\"Gâu\"); }\n}\nclass Printer {\n    void print(int x) {}\n    void print(String s) {}\n}",
      "| Tiêu chí | Overriding | Overloading |\n|---|---|---|\n| Quan hệ | Con viết lại method cha, cần kế thừa | Có thể viết các bản trong cùng class, không cần kế thừa |\n| Tên | Giữ nguyên | Giữ nguyên |\n| Tham số | Giữ nguyên | Phải khác |\n| Ví dụ | `Dog.speak()` thay bản cha | `print(1)` dùng bản `int`, `print(\"hi\")` dùng bản `String` |",
      "Mẹo nhớ: override là con ghi đè cha; overload là nạp thêm bản mới.",
      "### Bẫy hay gặp",
      "- **Đổi tham số không phải override.** Cha có `speak()` mà `Parrot` viết `speak(String word)` thì đó là overload.",
      "Đã chạy thử: trên JDK 21, `Animal p = new Parrot(); p.speak();` vẫn in `Animal: ...` khi `Parrot` chỉ thêm `speak(String word)`.",
      "- **Luôn ghi `@Override` khi định ghi đè.** Compiler báo lỗi ngay nếu method không thực sự override.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Overriding là class con viết lại method cha với cùng tên và tham số. Overloading là thêm method cùng tên nhưng khác tham số, không cần kế thừa. Em dùng @Override để compiler phát hiện trường hợp vô tình đổi tham số thay vì ghi đè.",
    ],
    widget: "overload-drill",
    widgetTitle: "Đây là Overriding hay Overloading?",
    trap: {
      title: "Tưởng override nhưng lại đổi tham số",
      text: "`Parrot.speak(String)` là overload, không phải override, nên `Animal p = new Parrot(); p.speak();` vẫn in \"Animal: ...\". Luôn ghi `@Override` để compiler báo lỗi.",
    },
    quiz: {
      question: "Class nào dưới đây dùng overloading?",
      options: [
        "Dog viết lại speak() của Animal bằng cùng tên và cùng tham số",
        "Một class có hai method print(int x) và print(String s)",
        "Cat có @Override trên method speak()",
        "Bird extends Animal và viết đè speak()",
      ],
      answer: 1,
      explain: "Overloading là nhiều method cùng tên, khác tham số, trong cùng một class. Ba đáp án còn lại đều là override.",
    },
    parts: [
      {
        id: "override-rules",
        title: "Luật khi override, và static method thì không override được",
        intro: [
          "**Override phải giữ hợp đồng của method cha để code gọi qua kiểu cha vẫn dùng được object con.**",
          "### Ví dụ: giữ quyền truy cập, thu hẹp kiểu trả về",
          "```java\nclass Factory {\n    public Object make() throws java.io.IOException { return new Object(); }\n}\nclass TextFactory extends Factory {\n    @Override public String make() { return \"text\"; }\n}",
          "### Ba luật compiler kiểm tra",
          "- Không thu hẹp quyền truy cập: cha `public void speak()` thì con không được dùng package-private `void speak()`. Ai gọi được bản cha phải gọi được bản con; mở từ `protected` lên `public` thì được.",
          "Đã chạy thử: `javac` báo `speak() in Dog cannot override speak() in Animal; attempting to assign weaker access privileges; was public` khi con thu hẹp quyền.",
          "- **{{covariant|covariant return}}** (kiểu trả về hiệp biến): cha trả `Object`, con trả `String` được vì `String` vẫn là `Object`. Trả kiểu rộng hơn thì lỗi biên dịch.",
          "- **Checked exception** (exception compiler buộc xử lý) không được rộng hơn: cha `throws IOException` thì con chỉ khai báo `IOException`, class con của nó, hoặc không khai báo. Bên gọi chỉ chuẩn bị `catch` theo hợp đồng cha. Xem bài Exception.",
          "### Static method chỉ bị che",
          "```java\nclass Animal { static String kind() { return \"Animal\"; } }\nclass Dog extends Animal { static String kind() { return \"Dog\"; } }",
          "| Loại method | Cơ chế | Căn cứ chọn |\n|---|---|---|\n| Instance method được override | Overriding | Object thật khi chạy |\n| Static method cùng tên và tham số | Hiding (che method) | Kiểu khai báo khi compile |",
          "- Static thuộc class, không thuộc object. Với `Animal x = new Dog()`, compiler chọn `Animal.kind()` cho `x.kind()`.",
          "Đã chạy thử: `x.kind()` trả `Animal`; đặt `@Override` lên static method khiến `javac` báo `static methods cannot be annotated with @Override`.",
        ],
        trap: {
          title: "Tưởng static method cũng đa hình",
          text: "`Animal x = new Dog(); x.kind();` gọi `Animal.kind()` vì static method được chọn theo kiểu khai báo. Đa hình (chọn theo object thật) chỉ áp dụng cho instance method được override.",
        },
        quiz: {
          question: "Animal và Dog cùng có static String kind(). Animal x = new Dog(); x.kind() trả về gì?",
          options: ["\"Dog\", vì object thật là Dog", "\"Animal\", vì static method chọn theo kiểu khai báo", "Lỗi biên dịch", "Ném exception lúc chạy"],
          answer: 1,
          explain: "Static method không override được mà chỉ bị che (hiding): compiler chọn theo kiểu khai báo Animal. Đã chạy trên JDK 21: x.kind() ra Animal.",
        },
      },
      {
        id: "overload-resolution",
        title: "Có nhiều bản overload khớp: compiler chọn bản nào?",
        intro: [
          "**Overload resolution (chọn bản nạp chồng) là việc compiler chọn method phù hợp với kiểu đối số theo các vòng ưu tiên, để lời gọi có kết quả xác định.**",
          "### Ví dụ: int khớp nhiều bản",
          "```java\nclass Choices {\n    static void m(long x) {}\n    static void m(Integer x) {}\n    static void m(int... x) {}\n    static void call() { m(5); }\n}",
          "`5` có kiểu `int`, không bản nào nhận đúng kiểu đó. Compiler thử từng vòng và dừng ở vòng đầu tìm được method phù hợp.",
          "| Vòng | Cho phép | Ví dụ |\n|---|---|---|\n| 1 | Khớp đúng hoặc widening (nới rộng kiểu), không boxing hay gom đối số varargs | `int` lên `long`, `float`, `double` |\n| 2 | Thêm boxing (bọc primitive thành object), có thể nới tiếp kiểu tham chiếu | `int` thành `Integer`, rồi `Number` hoặc `Object` |\n| 3 | Thêm gom đối số varargs (tham số số lượng biến đổi) | Các đối số `int` được gom cho `int...` |",
          "- Trong cùng vòng, bản cụ thể nhất thắng: `int` cụ thể hơn `long`.",
          "- Widening có từ Java đầu tiên; boxing và varargs thêm ở Java 5. Thứ tự này giữ kết quả của code cũ.",
        ],
        predict: {
          question: "Có `m(long)`, `m(Integer)` và `m(int...)`. Gọi `m(5)` thì bản nào chạy?",
          options: ["`m(Integer)`, vì 5 đổi thành Integer", "`m(long)`, vì widening thắng boxing", "`m(int...)`", "Lỗi biên dịch vì mơ hồ"],
          answer: 1,
          explain: "Vòng 1 chỉ xét khớp đúng và widening. `int` nới lên `long` được, nên compiler dừng ngay ở vòng 1 và không xét boxing.",
        },
        widgetTitle: "Chạy thử: compiler chọn bản nào",
        compare: [
          way(
            "Widening và boxing",
            `static void m(long x)    { print("long"); }
static void m(Integer x) { print("Integer"); }
static void m(int... x)  { print("varargs"); }

static void q(int x)  { print("int"); }
static void q(long x) { print("long"); }`,
            [
              ask("`m(5)`", ok("Đã chạy: in `long`. Widening (vòng 1) thắng boxing (vòng 2).")),
              ask("`q(5)`", ok("Đã chạy: in `int`, khớp đúng.")),
              ask("`byte b = 1; q(b);`", ok("Đã chạy: in `int`. Cả `int` lẫn `long` đều nới được, bản cụ thể hơn thắng.")),
            ],
            "Vòng 1 tìm được thì không bao giờ xét tới boxing.",
          ),
          way(
            "Boxing và varargs",
            `static void n(Integer x) { print("Integer"); }
static void n(int... x)  { print("varargs"); }

static void p(Object x)  { print("Object"); }
static void p(int... x)  { print("varargs"); }`,
            [
              ask("`n(5)`", ok("Đã chạy: in `Integer`. Boxing (vòng 2) thắng varargs (vòng 3).")),
              ask("`p(5)`", ok("Đã chạy: in `Object`. `5` boxing thành `Integer` rồi nới lên `Object`, vẫn là vòng 2, nên varargs thua.")),
            ],
            "Varargs luôn là lựa chọn cuối cùng.",
          ),
        ],
        takeaway: {
          lines: [
            "Thứ tự chọn overload: khớp đúng → widening → boxing → varargs. Trong cùng một vòng, bản cụ thể nhất thắng.",
          ],
        },
        quiz: {
          question: "Có `p(Object x)` và `p(int... x)`. Gọi `p(5)` in gì?",
          options: ["varargs, vì 5 là int", "Object, vì boxing rồi nới lên Object vẫn đứng trước varargs", "Lỗi biên dịch vì mơ hồ", "Tuỳ JVM"],
          answer: 1,
          explain: "Varargs chỉ được xét ở vòng 3. Vòng 2 đã tìm được `p(Object)` qua boxing `int` → `Integer` → `Object`. Đã chạy trên JDK 21: in `Object`.",
        },
      },
    ],
  },
  {
    id: "polymorphism",
    title: "Phần 6: Câu bẫy phỏng vấn: JVM chọn method lúc nào?",
    scene: "poly",
    intro: [
      "**Java chọn overload khi biên dịch theo kiểu khai báo, còn chọn bản override khi chạy theo object thật; phân biệt hai bước giúp tránh gọi nhầm method.**",
      "### Ví dụ: object String, biến Object",
      "```java\nclass Printer {\n    void print(Object value) {}\n    void print(String value) {}\n    void call() {\n        Object value = \"hello\";\n        print(value); // chọn print(Object)\n    }\n}",
      "| Cơ chế | Chọn lúc nào | Dựa vào gì |\n|---|---|---|\n| Overloading | Compile time (lúc biên dịch) | Kiểu khai báo của biến truyền vào |\n| Overriding | Runtime (lúc chạy chương trình) | Object thật nhận lời gọi |",
      "Đổi kiểu khai báo và object thật trong widget để so sánh. Ở phần Overloading, object thật luôn là `\"hello\"`, nhưng compiler chỉ nhìn kiểu khai báo.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Em phân biệt bằng thời điểm chọn và căn cứ chọn. Overloading được chọn lúc compile theo kiểu khai báo của đối số, nên biến Object giữ String vẫn chọn print(Object). Overriding được chọn lúc runtime theo object thật nhận lời gọi.",
    ],
    widget: "dispatch",
    widgetTitle: "Máy chọn method",
    takeaway: {
      lines: [
        "**Override**: chọn lúc chạy, theo object thật.",
        "**Overload**: chọn lúc compile, theo kiểu khai báo.",
      ],
    },
    trap: {
      title: "Overload chọn lúc compile, theo kiểu khai báo",
      text: "`Object o = \"hello\"; print(o);` gọi `print(Object)` chứ không phải `print(String)`, vì compiler chỉ nhìn kiểu khai báo. Override mới chọn lúc chạy theo object thật.",
    },
    quiz: {
      question: "Object o = \"hello\"; gọi print(o) khi có print(Object) và print(String). Kết quả?",
      options: ["print(String), vì object thật là String", "print(Object), vì overload được chọn theo kiểu khai báo lúc compile", "Lỗi biên dịch vì mơ hồ", "Tuỳ JVM"],
      answer: 1,
      explain:
        "Overload resolution diễn ra lúc compile và chỉ nhìn kiểu khai báo (Object). Kết quả đã chạy thật trên JDK 21: print(Object).",
    },
  },
  {
    id: "abstraction",
    title: "Phần 7: Abstraction, cắm thêm cổng thanh toán mà không sửa code",
    scene: "abs",
    intro: [
      "**Abstraction (trừu tượng hoá) chỉ lộ một thứ làm được gì và giấu cách làm, để code gọi không phụ thuộc chi tiết hiện thực.**",
      "### Ví dụ: đổi cổng thanh toán, giữ nguyên service",
      "```java\ninterface PaymentGateway { boolean charge(long amount); }\nclass OrderService {\n    private final PaymentGateway gateway;\n    OrderService(PaymentGateway gateway) { this.gateway = gateway; }\n    boolean pay(long amount) { return gateway.charge(amount); }\n}",
      "- **Interface** (hợp đồng) quy định ai làm cổng thanh toán phải có `charge(long amount)`.",
      "- **`implements`** (hiện thực hợp đồng), như `class MomoGateway implements PaymentGateway`, nghĩa là class đáp ứng chuẩn và tự viết cách làm. `MomoGateway` và `ZaloPayGateway` mỗi class viết `charge()` riêng.",
      "Hình dung ổ cắm điện nhận quạt, tivi hay sạc điện thoại: chỉ cần đúng chuẩn chân cắm, không cần biết thiết bị chạy thế nào.",
      "### Mở rộng mà không sửa code gọi",
      "- `OrderService` giữ biến kiểu `PaymentGateway` và gọi `gateway.charge(...)`, không cần biết object thật là MoMo hay ZaloPay. Đây cũng là cách dùng kiểu khai báo và object thật đã học (Phần 4).",
      "- Chọn cổng trong widget không làm code `OrderService` đổi. Thêm ZaloPay chỉ cần thêm class mới.",
      "- **Open/Closed** (mở cho mở rộng, đóng với sửa đổi) là thêm tính năng bằng class mới thay vì sửa code cũ đang chạy tốt. Xem bài SOLID để học kỹ hơn.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Abstraction cho bên gọi biết object làm được gì, không phải biết làm thế nào. Em để OrderService gọi qua PaymentGateway, còn từng cổng tự hiện thực charge. Khi thêm cổng mới, em thêm implementation mà không sửa service, phù hợp nguyên tắc Open/Closed.",
    ],
    widget: "gateway",
    widgetTitle: "Đổi implementation, giữ nguyên OrderService",
    after: [
      "Phân biệt nhanh: Abstraction giấu độ phức tạp (người dùng thấy gì). Encapsulation giấu dữ liệu (ai được sửa gì, theo quy tắc nào). Hai thứ bổ trợ nhau.",
    ],
    trap: {
      title: "Nhầm Abstraction với Encapsulation",
      text: "Abstraction giấu độ phức tạp (người dùng thấy gì), Encapsulation giấu dữ liệu và bảo vệ quy tắc (ai được sửa gì). Hai thứ bổ trợ nhau nhưng không thay thế nhau.",
    },
    quiz: {
      question: "Trong Spring, đâu là ví dụ rõ nhất của abstraction?",
      options: [
        "Đánh dấu field là private",
        "Service inject một interface (PaymentGateway), Spring cung cấp implementation cụ thể",
        "Dùng Lombok @Getter",
        "Kế thừa từ một BaseEntity",
      ],
      answer: 1,
      explain: "Service phụ thuộc vào hợp đồng (interface), không phụ thuộc chi tiết. Đổi implementation không phải sửa service.",
    },
  },
  {
    id: "interface-vs-abstract",
    title: "Phần 8: Câu xoáy: Interface vs Abstract class",
    scene: "ivsa",
    intro: [
      "**Interface và abstract class (lớp trừu tượng) đều đặt hợp đồng cho class con, nhưng khác khả năng giữ state (trạng thái) và chia sẻ code.**",
      "### Ví dụ: vừa có nền tảng chung, vừa có nhiều khả năng",
      "```java\nabstract class Animal {\n    final String name;\n    Animal(String name) { this.name = name; }\n    String describe() { return name + \" says \" + sound(); }\n    abstract String sound();\n}\ninterface Flyable { void fly(); }\ninterface Swimmable { void swim(); }\nclass Duck extends Animal implements Flyable, Swimmable {\n    Duck() { super(\"Duck\"); }\n    @Override String sound() { return \"quack\"; }\n    public void fly() { System.out.println(\"Duck flies\"); }\n    public void swim() { System.out.println(\"Duck swims\"); }\n}",
      "### Interface và abstract class chứa gì?",
      "| Tiêu chí | Abstract class | Interface |\n|---|---|---|\n| Bản chất | Class dở dang, không `new` trực tiếp | Hợp đồng mô tả class làm được gì |\n| Field instance và constructor | Có, để chia sẻ state và khởi tạo | Không có |\n| Method abstract | Có, chưa có thân, con phải hiện thực | Là dạng mặc định của method không có thân |\n| Method có code | Có | `default`, `static` từ Java 8; `private` từ Java 9 để dùng chung code giữa các default method |\n| Hằng số | Có thể khai báo | Field luôn là `public static final` |\n| Số lượng class được kế thừa hoặc interface được hiện thực | Chỉ `extends` một class | `implements` nhiều interface |",
      "- `Animal` giữ `name`, chia sẻ `describe()` và để con quyết định `sound()`. `Duck` vừa kế thừa `Animal`, vừa hiện thực `Flyable` và `Swimmable`.",
      "Đã chạy thử: tạo trực tiếp abstract class bị compiler báo `is abstract; cannot be instantiated`. Trên JDK 21, ví dụ Duck cho các dòng `Duck says quack`, `Duck flies`, `Duck swims`.",
      "### Chọn loại nào?",
      "- Mặc định chọn interface làm chuẩn như cổng thanh toán đã học (Phần 7).",
      "- Khi nhiều implementation trùng code và state, thêm abstract class hiện thực interface đó. JDK dùng chuỗi `List`, `AbstractList`, `ArrayList` theo cách này.",
      "Thử phân loại các đặc điểm trong widget bên dưới.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Interface mô tả hợp đồng và cho một class hiện thực nhiều khả năng. Abstract class phù hợp khi cần chia sẻ state, constructor và code, nhưng một class chỉ kế thừa được một class. Em mặc định dùng interface, rồi thêm abstract class nếu các implementation thật sự có phần chung.",
    ],
    widget: "classify",
    widgetTitle: "Phân loại: đặc điểm này thuộc về ai?",
    after: [
      "Câu hỏi nối tiếp hay gặp: **diamond problem**. `Flyable` và `Swimmable` cùng có `default String hello()`, `Duck implements Flyable, Swimmable` thì `Duck` thừa hưởng bản nào? Java không tự chọn. Đã chạy `javac`: `types Flyable and Swimmable are incompatible; class Duck inherits unrelated defaults for hello() from types Flyable and Swimmable`.",
      "Cách sửa: `Duck` bắt buộc override `hello()`, và bên trong có thể gọi bản của từng interface bằng cú pháp `Flyable.super.hello()`. Ví dụ `return Flyable.super.hello() + \"+\" + Swimmable.super.hello();` đã chạy ra `fly+swim`. Với class thì không có chuyện này, vì Java chỉ cho `extends` một class.",
    ],
    takeaway: {
      lines: [
        "Mặc định chọn interface. Khi nhiều implementation trùng code và state, thêm abstract class implement interface đó.",
      ],
    },
    trap: {
      title: "Nói interface không có code từ Java 8",
      text: "Interface có `default` và `static` method từ Java 8, `private` method từ Java 9, nhưng vẫn không có field instance (state) và constructor, và một class implement được nhiều interface.",
    },
    quiz: {
      question: "Java 8 đã có default method. Interface còn khác abstract class ở điểm cốt lõi nào?",
      options: [
        "Không còn khác gì",
        "Interface không có state (field instance) và constructor; một class implement được nhiều interface",
        "Interface chạy nhanh hơn",
        "Abstract class không có method abstract",
      ],
      answer: 1,
      explain: "Default method chỉ thêm hành vi mặc định. Interface vẫn không giữ state, không có constructor, và hỗ trợ đa implement.",
    },
    parts: [
      {
        id: "generics-invariance",
        title: "Generics: vì sao List<Integer> không phải List<Number>",
        intro: [
          "**Generics (kiểu tham số) cho class hoặc method dùng nhiều kiểu dữ liệu mà vẫn kiểm tra an toàn kiểu lúc compile, thay vì chờ lỗi ép kiểu khi chạy.**",
          "### Ví dụ: vì sao List<Integer> không phải List<Number>",
          "```java\njava.util.List<Integer> ints = new java.util.ArrayList<>();\n// java.util.List<Number> nums = ints; // không hợp lệ\n// Nếu gán được, nums.add(2.5) sẽ đưa Double vào list Integer.",
          "- Interface cung cấp hợp đồng cho nhiều class; generics cho nhiều kiểu dữ liệu, như `List<T>`, `Map<K, V>`, `Optional<T>`. `T` là tham số kiểu, được điền khi dùng như `List<String>`.",
          "- Trước Java 5, `List` chứa `Object`. Thêm nhầm `Integer` vào danh sách tên khách hàng vẫn compile, rồi ép `(String)` lúc đọc mới ném `ClassCastException`, có thể ở màn hình khác.",
          "- Generics đưa lỗi về compile và bỏ nhu cầu ép kiểu thủ công khi đọc.",
          "### Invariance và mảng",
          "**Invariance** (bất biến kiểu) nghĩa là dù `Integer` là `Number`, `List<Integer>` không phải `List<Number>`, để không ai thêm `Double` vào list số nguyên.",
          "Đã chạy thử: `javac` báo `incompatible types: List<Integer> cannot be converted to List<Number>` khi thử gán.",
          "| Cấu trúc | Phép gán | Khi bắt lỗi |\n|---|---|---|\n| Generics | Không cho gán `List<Integer>` sang `List<Number>` | Compile |\n| Mảng, đọc thêm không bắt buộc | Cho gán `Object[] arr = new String[1]` | Khi lưu phần tử sai kiểu lúc chạy |",
          "Đã chạy thử: với mảng trên, `arr[0] = 42` ném `ArrayStoreException: java.lang.Integer`.",
          "Đây là nhánh riêng với interface và abstract class. Nếu mới học, có thể đọc bài truyền tham trị trước (Phần 9). Sau đó quay lại; wildcard và PECS ngay sau chỉ cần khi đã quen `List<Integer>` và `List<Number>`.",
        ],
        predict: {
          question: "Method khai báo `double sum(List<Number> nums)`. Gọi `sum(ints)` với `List<Integer> ints = List.of(1, 2, 3)` thì sao?",
          options: [
            "Chạy được, in 6.0",
            "Lỗi biên dịch: `List<Integer>` không đổi được sang `List<Number>`",
            "Chạy được nhưng ném `ClassCastException`",
            "Chạy được nhưng in 0",
          ],
          answer: 1,
          explain: "Generics bất biến: `List<Integer>` không phải là `List<Number>`. Cách chữa (wildcard) ở phần ngay sau.",
        },
        quiz: {
          question: "Vì sao Java không cho gán `List<Integer>` cho biến `List<Number>`?",
          options: [
            "Vì `Integer` không phải con của `Number`",
            "Vì nếu được thì có thể `add` một `Double` vào list mà thực chất là list `Integer`",
            "Vì `List` là interface",
            "Vì generics bị xoá lúc chạy",
          ],
          answer: 1,
          explain: "Cho phép thì `nums.add(2.5)` qua `List<Number>` sẽ làm hỏng list số nguyên gốc. Cấm gán ngay lúc compile là cách an toàn nhất.",
        },
      },
      {
        id: "generics-pecs",
        title: "Wildcard và PECS",
        senior: true,
        intro: [
          "**Wildcard (`?`, một kiểu nào đó) giúp method nhận nhiều kiểu generics liên quan mà vẫn giữ an toàn kiểu khi đọc hoặc ghi.**",
          "### Ví dụ: tính tổng nhiều kiểu số",
          "```java\nstatic double sum(java.util.List<? extends Number> nums) {\n    double total = 0;\n    for (Number n : nums) total += n.doubleValue();\n    return total;\n}",
          "`sum(List<Number>)` chỉ nhận đúng `List<Number>`, quá chặt nếu cần nhận cả `List<Integer>` và `List<Double>`.",
          "| Khai báo | Kiểu list nhận được | Đọc ra | Thêm vào |\n|---|---|---|---|\n| `List<? extends Number>` | Một kiểu là Number hoặc con của Number | `Number` | Chỉ `null`, vì không biết kiểu cụ thể |\n| `List<? super Integer>` | `Integer`, `Number`, `Object` | Chỉ chắc là `Object` | `Integer` |\n| `List<?>` | Bất kỳ kiểu phần tử | `Object` | Chỉ `null` |",
          "### Ví dụ: super để ghi, extends để đọc",
          "```java\njava.util.List<? super Integer> out = new java.util.ArrayList<Number>();\nout.add(42);\njava.util.List<? extends Number> in = java.util.List.of(1, 2.5);\nNumber value = in.get(0);\n// in.add(1); // không hợp lệ: không biết kiểu phần tử thật",
          "### Quy tắc PECS",
          "- **Producer Extends** (nguồn cung cấp dùng extends): method lấy `T` ra từ tham số, nên dùng `? extends T`.",
          "- **Consumer Super** (đích nhận dùng super): method đưa `T` vào tham số, nên dùng `? super T`. Đích trong ví dụ chắc chắn nhận được `Integer`.",
          "- JDK áp dụng đúng quy tắc này: `Collections.copy(List<? super T> dest, List<? extends T> src)`.",
        ],
        widgetTitle: "Cùng một method tính tổng, hai cách khai báo tham số",
        compare: [
          way(
            "Tham số List<Number>",
            `static double sum(List<Number> nums) {
  double s = 0;
  for (Number n : nums) s += n.doubleValue();
  return s;
}
List<Integer> ints = List.of(1, 2, 3);
sum(ints);`,
            [
              ask("Gọi với `List<Integer>`", bad("Đã chạy `javac`: `incompatible types: List<Integer> cannot be converted to List<Number>`.")),
              ask("Gọi với `List<Double>`", bad("Cũng lỗi biên dịch: chỉ nhận đúng `List<Number>`.")),
            ],
            "Quá chặt: chỉ nhận đúng một kiểu list.",
          ),
          way(
            "extends để đọc, super để ghi",
            `static double sum(List<? extends Number> nums) { ... }   // chỉ đọc

static <T> void copy(List<? extends T> src, List<? super T> dst) {
  for (T x : src) dst.add(x);
}`,
            [
              ask("`sum` với `List<Integer>` và `List<Double>`", ok("Đã chạy: `sum(List.of(1, 2, 3))` ra `6.0`, `sum(List.of(1.5, 2.5))` ra `4.0`.")),
              ask("`copy(ints, nums)` và `copy(ints, objs)`", ok("Đã chạy: chép `[1, 2, 3]` vào được cả `List<Number>` lẫn `List<Object>`.")),
              ask("Trong `sum`, thử `nums.add(1)`", bad("Đã chạy `javac`: `incompatible types: int cannot be converted to CAP#1`. Với `extends`, compiler không biết list thật là của kiểu nào nên cấm thêm.")),
            ],
            "Producer extends, consumer super: method nhận được nhiều kiểu list mà vẫn an toàn kiểu.",
          ),
        ],
        takeaway: {
          lines: [
            "`List<Integer>` không phải `List<Number>` (invariance), để không ai nhét được `Double` vào list số nguyên.",
            "PECS: lấy ra thì `? extends T`, bỏ vào thì `? super T`.",
          ],
        },
        quiz: {
          question: "Method chỉ **thêm** các `Integer` vào list được truyền vào. Khai báo tham số nào linh hoạt nhất mà vẫn an toàn?",
          options: ["`List<? extends Integer>`", "`List<? super Integer>`", "`List<Integer>`", "`List<?>`"],
          answer: 1,
          explain: "List là consumer (nhận dữ liệu) nên dùng `super`: nhận được `List<Integer>`, `List<Number>`, `List<Object>`. Với `extends` thì không thêm được gì, còn `List<Integer>` chỉ nhận đúng một kiểu.",
        },
      },
      {
        id: "generics-erasure",
        title: "Type erasure: lúc chạy không còn T",
        intro: [
          "**Type erasure (xoá kiểu) là việc compiler kiểm tra generics rồi thay tham số kiểu bằng giới hạn của nó, để bytecode dùng chung được với thư viện trước Java 5.**",
          "### Ví dụ: kiểm tra List khi chạy",
          "```java\nclass Checks {\n    boolean isList(Object value) {\n        // return value instanceof java.util.List<String>; // không hợp lệ\n        return value instanceof java.util.List<?>;\n    }\n}",
          "- `T` thành `Object` nếu không ghi giới hạn, hoặc `Number` nếu khai báo `T extends Number`. Compiler chèn phép ép kiểu ở chỗ đọc ra.",
          "- `List<String>` và `List<Integer>` không tạo hai class runtime khác nhau: tham số kiểu không phân biệt class khi chạy.",
          "### Những việc cần T lúc chạy",
          "| Cách viết | Vì sao không hợp lệ | Chẩn đoán compiler |\n|---|---|---|\n| `new T()` | Không biết class cụ thể để tạo object | Không thể khởi tạo tham số kiểu |\n| `new T[n]` | Không biết kiểu phần tử để tạo mảng | `generic array creation` |\n| `o instanceof List<String>` | Khi chạy chỉ kiểm tra được List, không phải kiểu phần tử | `Object cannot be safely cast to List<String>` |\n| `m(List<String>)` và `m(List<Integer>)` | Cả hai bị xoá thành `m(List)` | `name clash: ... have the same erasure` |",
          "### Cách 1: mang Class<T> theo",
          "```java\nstatic <T> T[] make(Class<T> type, int n) {\n    @SuppressWarnings(\"unchecked\")\n    T[] result = (T[]) java.lang.reflect.Array.newInstance(type, n);\n    return result;\n}",
          "`Class<T>` mang kiểu cụ thể tới runtime khi cần tạo object hay mảng đúng kiểu.",
          "### Cách 2: giữ kiểu trong khai báo class cha",
          "```java\n// Với Jackson và class Order trong ứng dụng:\n// new com.fasterxml.jackson.core.type.TypeReference<java.util.List<Order>>() {};\n// Với Spring:\n// new org.springframework.core.ParameterizedTypeReference<java.util.List<Order>>() {};",
          "Jackson dùng `TypeReference`, Spring dùng `ParameterizedTypeReference`: class con vô danh giữ tham số kiểu ở khai báo class cha trong file class, để **reflection** (đọc thông tin kiểu khi chạy) đọc lại được.",
        ],
        predict: {
          question: "`List<String> a = new ArrayList<>(); List<Integer> b = new ArrayList<>();`. `a.getClass() == b.getClass()` cho gì?",
          options: ["false, vì khác tham số kiểu", "true, lúc chạy cả hai chỉ là `java.util.ArrayList`", "Lỗi biên dịch", "Tuỳ JVM"],
          answer: 1,
          explain: "Sau khi xoá kiểu, cả hai là cùng class `java.util.ArrayList`. Tham số kiểu chỉ tồn tại lúc compile.",
        },
        widgetTitle: "Cần T lúc chạy: hai cách viết",
        compare: [
          way(
            "Dùng T trực tiếp lúc chạy",
            `class Box<T> {
  T[] make(int n) { return new T[n]; }
  static boolean check(Object o) { return o instanceof List<String>; }
}`,
            [
              ask("`new T[n]`", bad("Đã chạy `javac`: `generic array creation`.")),
              ask("`o instanceof List<String>`", bad("Đã chạy `javac`: `Object cannot be safely cast to List<String>`.")),
              ask("So class của `List<String>` và `List<Integer>`", bad("Đã chạy: `a.getClass() == b.getClass()` là `true`, tên class là `java.util.ArrayList`. Không có gì để phân biệt.")),
            ],
            "Lúc chạy không còn T, nên mọi thao tác cần T đều bị chặn.",
          ),
          way(
            "Truyền Class<T> vào",
            `static <T> T[] make(Class<T> type, int n) {
  return (T[]) Array.newInstance(type, n);
}
String[] arr = make(String.class, 3);
boolean isList = o instanceof List<?>;`,
            [
              ask("Tạo mảng kiểu T", ok("Đã chạy: ra `String[] length=3`. `Class<T>` mang kiểu thật tới lúc chạy.")),
              ask("Kiểm tra o có phải List", ok("Đã chạy: `o instanceof List<?>` là `true`. Chỉ hỏi được \"có phải List\", không hỏi được List của gì.")),
            ],
            "Cần kiểu lúc chạy thì phải tự mang nó theo, bằng `Class<T>` hoặc `TypeReference`.",
          ),
        ],
        takeaway: {
          title: "Chuỗi nhân quả cần nhớ",
          lines: [
            "Compiler kiểm tra T rồi xoá nó → lúc chạy `List<String>` và `List<Integer>` là cùng một class → không `new T[]`, không `instanceof List<String>`, không overload chỉ khác tham số kiểu.",
          ],
        },
        quiz: {
          question: "Vì sao Spring cần `new ParameterizedTypeReference<List<Order>>() {}` thay vì `List<Order>.class`?",
          options: [
            "Vì `List<Order>.class` chạy chậm",
            "Vì tham số kiểu bị xoá lúc chạy; class con vô danh giữ lại `List<Order>` ở khai báo class cha để reflection đọc được",
            "Vì Order không có constructor rỗng",
            "Vì Spring không hỗ trợ List",
          ],
          answer: 1,
          explain: "`List<Order>.class` không tồn tại vì chỉ có một class `List` lúc chạy. Dấu `{}` tạo class con vô danh, và kiểu ghi ở `extends ParameterizedTypeReference<List<Order>>` được lưu trong file class.",
        },
      },
    ],
  },
  {
    id: "pass-by-value",
    title: "Phần 9: Câu bẫy cuối: Java truyền tham trị hay tham chiếu?",
    scene: "pbv",
    intro: [
      "**Pass-by-value (truyền tham trị) nghĩa là Java luôn đưa bản sao giá trị cho method, không đưa biến gốc của bên gọi.**",
      "### Ví dụ: tăng số, sửa object và gán lại tham số",
      "```java\nclass Dog {\n    String name;\n    Dog(String name) { this.name = name; }\n}\nclass Changes {\n    static void inc(int x) { x++; }\n    static void rename(Dog d) { d.name = \"Lu\"; }\n    static void reassign(Dog d) { d = new Dog(\"Lu\"); }\n}",
      "Đã chạy thử: với `int n = 5; inc(n);`, `n` vẫn là 5 vì method chỉ tăng bản sao.",
      "- Biến `Dog d` không chứa object chó. Nó giữ giá trị tham chiếu tới object trong **heap** (vùng chứa object), có thể hình dung như địa chỉ nhà.",
      "- Gọi `rename(d)` giống photocopy tờ giấy ghi địa chỉ. Hai tờ giấy chỉ cùng ngôi nhà, nên sửa đồ trong nhà bằng `d.name = \"Lu\"` thì bên ngoài thấy.",
      "- `d = new Dog(\"Lu\")` chỉ ghi địa chỉ mới lên tờ copy. Tờ gốc của bên gọi vẫn chỉ ngôi nhà cũ.",
      "| Thao tác trong method | Thay đổi gì | Bên gọi có thấy thay đổi không? |\n|---|---|---|\n| `x++` | Bản sao giá trị số | Không |\n| `d.name = \"Lu\"` | Field của object chung | Có |\n| `d = new Dog(\"Lu\")` | Tham số local trỏ object mới | Không đổi biến gốc |",
      "Bấm từng lệnh để xem **stack** (vùng chứa các biến trong mô hình minh hoạ) và heap thay đổi.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Java luôn truyền tham trị, tức sao chép giá trị cho tham số. Với object, giá trị được sao chép là tham chiếu, nên hai biến có thể trỏ cùng object. Sửa field qua tham số tác động object chung, nhưng gán lại tham số không đổi biến của bên gọi.",
    ],
    predict: {
      question: "`d` trỏ tới `Dog(\"Milu\")`. `rename(d)` làm `d.name = \"Lu\"`, `reassign(d)` làm `d = new Dog(\"Lu\")`. Method nào đổi được `d.name` ở `main()`?",
      options: ["Chỉ `rename`", "Chỉ `reassign`", "Cả hai", "Không method nào"],
      answer: 0,
      explain: "Cả hai nhận bản copy của địa chỉ. `rename` sửa đồ trong ngôi nhà chung nên bên ngoài thấy. `reassign` chỉ viết địa chỉ mới lên tờ copy, tờ gốc ở `main()` vẫn chỉ `Milu`.",
    },
    widget: "memory",
    widgetTitle: "Bộ nhớ: stack và heap",
    after: [
      "Chạy thật: sau `reassign(d)` thì `d.name` vẫn là `Milu`; sau `rename(d)` thì thành `Lu`.",
    ],
    trap: {
      title: "Java truyền tham chiếu",
      text: "Java luôn truyền giá trị. Với object, giá trị được copy là địa chỉ, nên sửa field qua tham số đổi object thật, còn gán lại tham số (`d = new Dog()`) thì không ảnh hưởng biến bên ngoài.",
    },
    quiz: {
      question: "Sau reassign(d) với `d = new Dog(\"Lu\")` bên trong method, d.name ở main() là gì?",
      options: ["\"Lu\"", "\"Milu\"", "null", "Lỗi biên dịch"],
      answer: 1,
      explain:
        "Tham số là bản copy của địa chỉ. Gán lại bản copy chỉ đổi biến cục bộ trong method; biến ở main() vẫn trỏ Dog \"Milu\". Đã chạy thật: after reassign: Milu.",
    },
  },
  {
    id: "tell-dont-ask",
    title: "Phần 10: Tell, Don't Ask: để quy tắc nằm cùng dữ liệu",
    scene: "tda",
    intro: [
      "**Tell, Don't Ask (bảo, đừng hỏi) là giao hành động cho object để quy tắc nằm cùng dữ liệu, thay vì lấy dữ liệu ra rồi tự quyết thay nó.**",
      "### Ví dụ: quy tắc rải ở service",
      "```java\n// Trong PaymentService:\nif (a.getBalance() >= amount) {\n    a.setBalance(a.getBalance() - amount);\n}\n// RefundJob viết sau có thể quên kiểm tra:\na.setBalance(a.getBalance() - fee);",
      "**Anemic domain model** (object thiếu máu) là object chỉ có dữ liệu, field private cùng getter/setter, còn hành vi nằm bên ngoài như `PaymentService`.",
      "### Đưa quy tắc về Account",
      "```java\nclass Account {\n    private long balance = 100;\n    void withdraw(long amount) {\n        if (amount <= 0) throw new IllegalArgumentException();\n        if (amount > balance) throw new IllegalStateException();\n        balance -= amount;\n    }\n}",
      "| Cách viết | Quy tắc nằm đâu? | Khi thêm RefundJob vài tháng sau |\n|---|---|---|\n| Hỏi getter rồi gọi setter | Mọi nơi dùng dữ liệu | Có thể quên kiểm tra số dư, làm số dư âm |\n| Bảo `account.withdraw(500)` | Trong Account | Ai gọi cũng qua cùng cửa kiểm tra |",
      "- Đây là cách bảo vệ `BankAccount` bằng encapsulation thật sự, không chỉ đặt field private cho đẹp (Phần 1).",
      "Đã chạy thử: hai cách viết trong widget đã chạy trên JDK 21. Bấm thử để so sánh.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Tell, Don't Ask là bảo object thực hiện hành động thay vì lấy dữ liệu ra tự quyết. Nếu service kiểm tra số dư rồi gọi setter, job viết sau có thể quên kiểm tra. Em đưa quy tắc vào Account.withdraw để mọi nơi gọi đều qua một cửa.",
    ],
    widget: "tell-ask",
    widgetTitle: "Cùng một Account, hai cách viết",
    after: [
      "Trả lời câu hỏi senior \"vì sao không sinh getter/setter cho mọi field?\": vì mỗi setter là một cửa không có người gác. Chỉ mở getter cho dữ liệu mà bên ngoài thật sự cần đọc, còn thay đổi thì dùng hành động có tên nghiệp vụ như `order.cancel(reason)`, `account.withdraw(amount)`.",
    ],
    takeaway: {
      title: "Chuỗi nhân quả cần nhớ",
      lines: [
        "Logic nằm ở service → quy tắc rải ở mọi nơi dùng → quên một nơi là số dư âm. Đưa quy tắc vào object thì chỉ còn một cửa.",
      ],
    },
    trap: {
      title: "Rải quy tắc ở mọi nơi dùng object",
      text: "Quy tắc nằm ở service thì `RefundJob` viết sau dễ quên kiểm tra. Đưa quy tắc vào `Account.withdraw()` để chỉ có một cửa.",
    },
    quiz: {
      question: "RefundJob gọi `account.setBalance(account.getBalance() - fee)` và số dư thành -50. Cách sửa gốc rễ là gì?",
      options: [
        "Thêm `if` kiểm tra số dư vào RefundJob",
        "Bỏ setBalance, thêm `withdraw()` vào Account để tự kiểm tra, mọi nơi chỉ gọi withdraw",
        "Đổi balance sang kiểu `Long` cho an toàn",
        "Thêm `synchronized` vào setBalance",
      ],
      answer: 1,
      explain:
        "Thêm `if` vào từng nơi gọi chỉ vá một chỗ, người viết sau vẫn quên được. Đưa quy tắc vào Account thì chỉ có một cửa. Đã chạy thật: withdraw(500) ném IllegalStateException, số dư vẫn 100.",
    },
  },
  {
    id: "lsp-strategy",
    title: "Phần 11: Liskov và Strategy: khi nào kế thừa sai, và thay bằng gì",
    scene: "lsp",
    intro: [
      "**Liskov Substitution Principle, LSP (nguyên tắc thay thế Liskov), yêu cầu thay object cha bằng object con mà code vẫn đúng, để kiểm tra quan hệ kế thừa có hợp lệ không.**",
      "### Ví dụ: Square làm hỏng giả định của Rectangle",
      "```java\nclass Rectangle {\n    int width, height;\n    void setWidth(int width) { this.width = width; }\n    void setHeight(int height) { this.height = height; }\n    int area() { return width * height; }\n}\nclass Square extends Rectangle {\n    @Override void setWidth(int side) { width = height = side; }\n    @Override void setHeight(int side) { width = height = side; }\n}",
      "- Trong toán học, hình vuông là hình chữ nhật. Trong code, `Rectangle` cho đổi chiều rộng và cao độc lập, còn `Square` phải đổi cả hai cùng lúc.",
      "Đã chạy thử: trên JDK 21, `r.setWidth(5); r.setHeight(4);` cho diện tích 20 với `Rectangle`, nhưng 16 với `Square`.",
      "### Sửa: chia sẻ hợp đồng Shape, không kế thừa Rectangle",
      "```java\ninterface Shape { int area(); }\nclass RectangleShape implements Shape {\n    private final int width, height;\n    RectangleShape(int width, int height) {\n        this.width = width;\n        this.height = height;\n    }\n    public int area() { return width * height; }\n}\nclass SquareShape implements Shape {\n    private final int side;\n    SquareShape(int side) { this.side = side; }\n    public int area() { return side * side; }\n}",
      "- Bỏ quan hệ kế thừa, cho cả hai hiện thực `Shape`. Không còn setter gây sai ý nghĩa; đa hình vẫn giữ nguyên mà không cần class cha.",
      "- Kế thừa có thể làm hỏng logic đã học trước đó (Phần 3). Bài Java 17 và 21 sẽ giải thích cách viết gọn bằng `sealed` (giới hạn class con) và `record` (class dữ liệu gọn).",
      "### Bẫy hay gặp",
      "- **Giống quan hệ ngoài đời chưa đủ để extends.** LSP xét hành vi mà code gọi đang dựa vào, không chỉ tên loại object.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> LSP yêu cầu object con thay được object cha mà không làm sai code gọi. Square kế thừa Rectangle có setter độc lập sẽ phá giả định vì đổi một chiều lại đổi cả chiều còn lại. Em bỏ quan hệ đó và dùng chung interface Shape để giữ đa hình mà không hứa sai hành vi.",
    ],
    widget: "lsp-strategy",
    widgetTitle: "Liskov và Strategy, chạy thật",
    trap: {
      title: "Đúng ngoài đời chưa chắc đúng trong code",
      text: "Hình vuông là hình chữ nhật trong toán, nhưng `Square extends Rectangle` làm `setWidth(5); setHeight(4)` ra diện tích 16. LSP xét hành vi, không xét quan hệ ngoài đời.",
    },
    quiz: {
      question: "Vì sao `Square extends Rectangle` vi phạm Liskov dù hình vuông là hình chữ nhật trong toán học?",
      options: [
        "Vì Square có ít field hơn Rectangle",
        "Vì Square không thể dùng thay Rectangle: sau setWidth(5), setHeight(4) diện tích ra 16 chứ không phải 20",
        "Vì Java không cho override setter",
        "Vì Square phải là abstract class",
      ],
      answer: 1,
      explain:
        "LSP xét hành vi, không xét quan hệ ngoài đời. Code đúng với Rectangle phải đúng với mọi lớp con. Square làm đổi chiều còn lại nên phá giả định đó.",
    },
    parts: [
      {
        id: "strategy",
        title: "Strategy: đổi một phần hành vi mà không tạo lớp con",
        intro: [
          "**Strategy (chiến lược) tách phần hành vi hay đổi thành interface để object giữ trong field, giúp đổi cách làm mà không tạo lớp con cho từng trường hợp.**",
          "### Ví dụ: tách cách tính phí khỏi Order",
          "```java\ninterface FeePolicy { long fee(long km); }\nclass Order {\n    private FeePolicy policy;\n    Order(FeePolicy policy) { this.policy = java.util.Objects.requireNonNull(policy); }\n    void changePolicy(FeePolicy policy) {\n        this.policy = java.util.Objects.requireNonNull(policy);\n    }\n    long shippingFee(long km) { return policy.fee(km); }\n}",
          "| Cách viết | Thêm cách tính mới | Đổi lúc chạy |\n|---|---|---|\n| `ExpressOrder`, `StandardOrder` | Mỗi cách tính thêm một class con | Object đơn hàng không đổi được class kế thừa |\n| Order giữ FeePolicy | Thêm class hiện thực interface, không sửa Order | Đổi policy đang giữ |",
          "- Dùng khi chỉ thay một phần hành vi như phí giao hàng hay giảm giá, thay vì nhân thêm class con.",
          "- Đây là đa hình qua **composition** (ghép object trong field), cũng là cách Spring inject bean (object do Spring quản lý). Quy tắc này đã gặp trước đó (Phần 3).",
          "Mở tab Strategy trong widget phía trên để đổi cách tính phí.",
          "### Câu trả lời mẫu khi phỏng vấn",
          "> Strategy tách phần hành vi hay đổi thành interface và để object giữ nó trong field. Với Order, mỗi cách tính phí là một FeePolicy, thêm cách tính không phải sửa Order. Đây là đa hình bằng composition, còn cho phép đổi policy lúc chạy thay vì tạo thêm class con.",
        ],
        quiz: {
          question: "Đơn hàng cần nhiều cách tính phí giao hàng (tiêu chuẩn, hoả tốc, miễn phí). Cách nào linh hoạt nhất?",
          options: [
            "Tạo lớp con StandardOrder, ExpressOrder, FreeOrder",
            "Tách interface FeePolicy, mỗi cách tính một class, Order giữ FeePolicy trong field",
            "Một method fee() với chuỗi if / else theo loại",
            "Cho Order kế thừa từ FeePolicy",
          ],
          answer: 1,
          explain: "Strategy để Order giữ hành vi trong field: thêm cách tính mới chỉ là thêm class, và đổi được cách tính lúc chạy. Lớp con thì chốt cứng lúc compile.",
        },
      },
    ],
  },
  {
    id: "rental-capstone",
    title: "Phần 12: Tổng hợp: hệ thống thuê xe",
    scene: "cap",
    intro: [
      "**Hệ thống thuê xe ghép các tính chất OOP để mỗi phần chịu một việc: biểu diễn xe, tính giá, đổi giảm giá và giữ booking hợp lệ.**",
      "### Ví dụ: giá xe qua hợp đồng chung",
      "```java\nabstract class Vehicle {\n    private final String plate;\n    Vehicle(String plate) { this.plate = plate; }\n    abstract long dailyRate();\n}\nclass Motorbike extends Vehicle {\n    Motorbike(String plate) { super(plate); }\n    @Override long dailyRate() { return 150_000; }\n}\nclass Car extends Vehicle {\n    Car(String plate) { super(plate); }\n    @Override long dailyRate() { return 700_000; }\n}",
      "| Thành phần | Vai trò |\n|---|---|\n| Abstraction và inheritance | `Vehicle` giữ biển số chung, khai báo `abstract long dailyRate()` |\n| Polymorphism | `Motorbike` trả 150.000, `Car` trả 700.000; code tính tiền chỉ gọi `vehicle.dailyRate()` |\n| Strategy | Interface `Discount` có cách không giảm hoặc giảm 10% khi thuê từ 7 ngày; `Booking` giữ nó trong field, không thêm class con |\n| Encapsulation | Field Booking là private; constructor từ chối `to` không sau `from`; `cancel()` khiến `total()` ném lỗi để không có trạng thái vô nghĩa |",
      "Đã chạy thử: Motorbike 3 ngày = 450.000; Car 3 ngày = 2.100.000; Car 7 ngày với giảm giá tuần = 4.410.000.",
      "Thử các tổ hợp xe, ngày thuê và giảm giá trong widget bên dưới.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Trong hệ thống thuê xe, Vehicle giữ biển số và hợp đồng dailyRate, còn từng loại xe tự định giá. Booking gọi qua hợp đồng đó và giữ Discount để đổi cách giảm giá bằng composition. Booking cũng tự kiểm tra ngày thuê và trạng thái huỷ để quy tắc luôn nằm cùng dữ liệu.",
    ],
    widget: "rental",
    widgetTitle: "Thuê xe: bốn tính chất trong một bài",
    trap: {
      title: "Thêm loại mới bằng nhánh if",
      text: "Thêm `Truck` bằng cách chèn `if (type == TRUCK)` vào `Booking.total()` là sửa code đang chạy. Thêm một class `Truck extends Vehicle` thì code cũ không đổi.",
    },
    quiz: {
      question: "Cần thêm loại xe `Truck` và một kiểu giảm giá mới. Cách nào ít phải sửa code cũ nhất?",
      options: [
        "Thêm nhánh `if (type == TRUCK)` vào Booking.total()",
        "Thêm class `Truck extends Vehicle` và một Discount mới, Booking và các code cũ không đổi",
        "Đổi Vehicle thành class cụ thể có field type",
        "Tạo `TruckBooking extends Booking`",
      ],
      answer: 1,
      explain:
        "Đây là kết quả của abstraction và polymorphism: thêm kiểu mới bằng class mới, không sửa code đã chạy tốt (Open/Closed).",
    },
  },
  {
    id: "oop-cheatsheet",
    title: "Phần 13: Bảng nhớ cho buổi phỏng vấn",
    scene: "outro",
    intro: [
      "**Bảng nhớ gom bảy ý quan trọng nhất cùng câu nói mẫu, giúp trả lời phỏng vấn theo mạch: là gì, giải quyết vấn đề gì, ví dụ trong dự án.**",
      "- Bấm từng dòng để xem ý chính và câu nên nói ra miệng.",
      "- Chuẩn bị ví dụ của chính bạn: người phỏng vấn thường hỏi xoáy ngay sau câu đầu.",
      "### Câu trả lời mẫu khi phỏng vấn",
      "> Em giải thích mỗi tính chất bằng định nghĩa, vấn đề nó giải quyết và ví dụ trong dự án. Chẳng hạn encapsulation giữ quy tắc số dư trong Account.withdraw thay vì rải kiểm tra ở các service. Sau câu trả lời đầu, em sẵn sàng nói rõ vì sao chọn cách đó và bẫy cần tránh.",
    ],
    widget: "oop-cheatsheet",
    widgetTitle: "Bảng nhớ: ý chính và câu nói mẫu",
    quiz: {
      question: "Người phỏng vấn hỏi: \"Vì sao không nên sinh getter/setter cho mọi field?\". Câu trả lời tốt nhất?",
      options: [
        "Vì getter/setter làm chương trình chạy chậm",
        "Vì setter không kiểm tra gì là một cửa không có người gác; nên mở hành động nghiệp vụ như withdraw() để quy tắc nằm cùng dữ liệu",
        "Vì Java chuẩn không cho phép setter",
        "Vì Lombok đã làm thay",
      ],
      answer: 1,
      explain: "Đây là Encapsulation kết hợp Tell, Don't Ask: bảo object làm việc thay vì lấy dữ liệu ra tự quyết.",
    },
  },
],
  cards: [
    { q: "4 tính chất của OOP là gì? Mỗi tính chất giải quyết vấn đề gì?", a: "Encapsulation bảo vệ quy tắc của dữ liệu, Abstraction giấu độ phức tạp, Inheritance tái sử dụng theo quan hệ là một, Polymorphism cho cùng lời gọi nhưng hành vi tuỳ object thật." },
    { q: "Đóng gói có phải là sinh getter/setter cho mọi field không?", a: "Không. Setter không kiểm tra gì thì chẳng khác field public. Hãy mở hành động nghiệp vụ như `withdraw()`, mỗi hành động tự kiểm tra quy tắc." },
    { q: "Vì sao nên ưu tiên composition thay vì inheritance?", a: "Class con phụ thuộc cách làm bên trong của class cha, thứ có thể đổi bất cứ lúc nào. Composition chỉ phụ thuộc API công khai." },
    { q: "Overriding và overloading chọn lúc nào, dựa vào gì?", a: "Overriding chọn lúc chạy theo object thật. Overloading chọn lúc compile theo kiểu khai báo của đối số." },
    { q: "Interface khác abstract class thế nào?", a: "Interface là hợp đồng, không có state hay constructor, implement được nhiều cái. Abstract class có field và constructor, chỉ extends được một." },
    { q: "Java truyền tham trị hay tham chiếu?", a: "Luôn tham trị. Với object, giá trị được copy là địa chỉ, nên sửa field qua tham số đổi object thật, còn gán lại tham số thì không ảnh hưởng bên ngoài." },
    { q: "Tell, Don't Ask nghĩa là gì?", a: "Bảo object làm việc (`account.withdraw(500)`) thay vì lấy dữ liệu ra rồi tự quyết. Quy tắc nằm cùng dữ liệu nên không ai quên kiểm tra." },
    { q: "Vì sao Square extends Rectangle vi phạm Liskov?", a: "Code đúng với Rectangle phải đúng với mọi lớp con. Square làm đổi cả hai chiều nên `setWidth(5); setHeight(4)` ra 16 thay vì 20." },
  ],
  modelAnswer:
    "OOP có 4 tính chất. Encapsulation là giấu dữ liệu và chỉ cho thay đổi qua method có kiểm tra quy tắc, ví dụ BankAccount chỉ có deposit/withdraw nên số dư không bao giờ âm. Abstraction là chỉ lộ ra object làm được gì, như interface PaymentGateway chỉ có charge(). Inheritance là tái sử dụng code theo quan hệ is-a, nhưng em ưu tiên composition vì kế thừa ràng buộc chặt. Polymorphism là cùng lời gọi nhưng hành vi khác nhau tuỳ object thật: overriding chọn lúc runtime, overloading chọn lúc compile. Về thiết kế, em theo Tell, Don't Ask: quy tắc nằm trong object (account.withdraw) thay vì rải ở service, và dùng Strategy thay cho lớp con khi chỉ cần đổi một phần hành vi, để không vi phạm Liskov. Ở dự án em, NotificationService gọi send() trên danh sách NotificationSender, thêm kênh Zalo chỉ cần thêm một class.",
};
