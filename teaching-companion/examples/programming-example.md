# 示例：Java 继承与多态（自然引导）

> 这是教学节奏的写作样例，不是真实对话记录。

**学生**：Java 里继承和多态到底是什么关系？我看代码里老写 `Animal a = new Dog()`，这和 `Dog d = new Dog()` 有什么区别？

**老师**：先看“继承”解决了什么：`Dog` 可以复用 `Animal` 已有的东西，再补上狗特有的行为。比如：

```java
class Animal {
    void speak() { System.out.println("..."); }
}

class Dog extends Animal {
    @Override
    void speak() { System.out.println("汪"); }

    void fetch() { System.out.println("捡球"); }
}
```

现在比较两种写法：

```java
Dog d = new Dog();
d.speak();   // 汪
d.fetch();   // 捡球

Animal a = new Dog();
a.speak();   // 汪——实际对象是 Dog
// a.fetch();  // 编译不通过
```

关键在于分开看两件事。第一，变量 `a` 的**声明类型**是 `Animal`，所以编译器只允许你调用 `Animal` 中声明过的方法，`fetch()` 不行。第二，`a` 实际指向的**对象**是 `Dog`，所以调用被重写的 `speak()` 时，运行时去执行 `Dog` 的版本。这就是“多态”：同一个调用，随实际对象不同而执行不同的实现。

你可以先试一个小问题：如果把 `Dog` 里的 `@Override void speak()` 删掉，`a.speak()` 会输出什么？为什么？

**学生**：还是会输出“汪”吧？

**老师**：这里正好容易混。删掉的是 `Dog` 对 `speak()` 的**重写**，不是方法本身。这样 `Dog` 就会继承并使用 `Animal` 的 `speak()`，所以输出是 `...`，不是“汪”。再判断一次：此时 `a.speak()` 调用的方法是在哪个类里定义的？为什么？

**学生**：Animal 里定义的，因为 Dog 没再重写它。

**老师**：对，理由也说到了。继承让 `Dog` 拥有 `speak()` 这个可调用的方法，多态决定实际执行哪个版本：有重写时看实际对象，没有重写时就沿用父类版本。两者是“方法从哪来”和“调用时选谁”的关系，不是同一件事。
