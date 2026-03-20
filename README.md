# 🌟 dAppSubManagement

## 🚀 1. Project overview

`dAppSubManagement` is a subscription management dApp built on Stellar Soroban with a React/Next.js frontend.

- `client/` - Next.js frontend UI for plan creation, subscription management, and user dashboard.
- `contract/` - Soroban smart contract implementation, Rust tests, and contract artifacts.

Features:
- Subscription lifecycle: create plan, subscribe, renew, cancel.
- Permissionless creator plan deployment and subscriber management.
- Comprehensive test suite for behavior and edge cases.

---

## 🌐 2. Production contract snapshot

- Network: **Stellar testnet**
- Contract address: `CBWMWUFTECCQX5VZHI5FUAZ3BMIWEWGVFGT7O4FCWRG35JFZUDUYXMBF`
- Deployed at: `2026-03-20 09:36:51 UTC`
- Contract ID: `CBWMWUFTECCQX5VZHI5FUAZ3BMIWEWGVFGT7O4FCWRG35JFZUDUYXMBF`

### 🔎 Contract verification
- Explorer: Stellar Expert (testnet)
- Contract hash: `691479c4...1367685b`
- Deployer: `GAKW...RZE6`

---

## 🖼️ 3. Visual reference

![Stellar contract deployment screenshot](https://github.com/user-attachments/assets/6f20c104-3604-48ff-9da3-6f029a2e1701)


---

## ⚙️ 4. Local setup

### 4.1 Frontend

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000`.

### 4.2 Contract tests

```bash
cd contract
cargo test
```

### 4.3 (Optional) Deploy to Stellar testnet

1. Build contract:
   ```bash
   cd contract
   cargo build --release
   ```
2. Deploy with Soroban CLI (replace `<wasm-path>` accordingly):
   ```bash
   soroban contract deploy --wasm target/wasm32-unknown-unknown/release/<contract>.wasm --network testnet
   ```
3. Use the returned contract address in your client config.

---

## 🧩 5. Repo status

- Remote: `https://github.com/swetajha3/dAppSubManagement`
- Branch: `master` (tracking `origin/master`)

Useful git commands:

```bash
git status
git log --oneline --decorate
git branch -vv
git remote -v
```

---

## 🤝 6. Contributing

1. Clone:

```bash
git clone https://github.com/swetajha3/dAppSubManagement.git
cd dAppSubManagement
```

2. Branch:

```bash
git checkout -b feature/<name>
```

3. Develop/test/lint.
4. Commit:

```bash
git commit -am "feat: ..."
```

5. Push and PR:

```bash
git push origin feature/<name>
```

---

## 📝 7. Notes

- Install `cargo`, `soroban` CLI, Node.js, and npm/yarn/pnpm.
- On Windows, use `git config --global credential.helper manager-core` for auth.
- Ensure Soroban testnet wallet is funded for deploy/interactions.
