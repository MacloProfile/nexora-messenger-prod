# Nexora · открытые компоненты клиента

Здесь можно проверить отдельные части Nexora 0.8 Preview. Полные приложения для Windows, Linux и Android проходят закрытое тестирование. Готовых установщиков здесь нет. Сервер, локальное хранилище и нативный модуль Android остаются закрытыми.

| Что можно проверить | Исходники и тесты |
| --- | --- |
| Как настольный клиент показывает адрес прокси и устанавливает соединение | [Модуль прокси и тест с локальным сокетом](apps/desktop/src/proxy.rs) |
| Какие данные принимает функция шифрования архива и как обрабатывает неверный ключ | [Код и тест архива](crates/crypto/src/archive.rs) |
| Как выглядят элементы интерфейса и как выбирается язык | [Компоненты рабочего стола](apps/desktop/src/design.rs) |
| Какие разрешения запрашивает Android, как передаются пакеты через соседей | [Манифест и код Java](apps/android), [симуляция цепочки](tests/MeshTest.java) |
| Как интерфейс показывает статусы и запускает звонок | [Код интерфейса](apps/web/ui), [браузерный тест](tests/browser_calls.cjs) |

## Запуск тестов

Понадобятся rustup с компилятором C и JDK 17. Версии Rust и зависимостей зафиксированы в [rust-toolchain.toml](rust-toolchain.toml) и [Cargo.lock](Cargo.lock).

```sh
cargo test --locked
javac -encoding UTF-8 --release 11 -d target/radio apps/android/Mesh.java tests/MeshTest.java
java -ea -cp target/radio dev.maclo.messenger.MeshTest
```

Java-тест моделирует маршрут до устройства с интернетом без настоящих телефонов. Для проверки компиляции Android-оболочки в Linux установите Android SDK 35 и Build Tools 35.0.0, задайте `ANDROID_HOME` и выполните `bash tests/android_sources.sh`. Этот шаг не создаёт APK.

Браузерный тест использует Chrome с виртуальными камерой и микрофоном. Запросы перехватываются внутри теста. Для запуска с Node.js 22 выполните

```sh
npm install --ignore-scripts --no-save --no-package-lock --no-audit --no-fund playwright-core@1.58.2
node tests/browser_calls.cjs
```

[Результаты проверок](https://github.com/MacloProfile/nexora-messenger-prod/actions) · [Условия закрытого тестирования](release/public/TERMS.ru.md) · [Лицензия Apache 2.0](LICENSE) · [Уведомления](NOTICE)

По этим компонентам нельзя проверить работу удалённого сервера или воспроизвести полное приложение. Не прикладывайте к сообщениям об ошибках пароли, ключи, данные профилей или переписку.
