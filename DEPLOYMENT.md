# dAppSubManagement Deployment Guide

Contract address: `CBWMWUFTECCQX5VZHI5FUAZ3BMIWEWGVFGT7O4FCWRG35JFZUDUYXMBF`

## Description

This repository contains:
- `client/` - Next.js frontend
- `contract/` - Soroban smart contract and tests

## Live contract information

- Network: Stellar testnet
- Contract ID: `CBWMWUFTECCQX5VZHI5FUAZ3BMIWEWGVFGT7O4FCWRG35JFZUDUYXMBF`
- Deployed at: `2026-03-20 09:36:51 UTC`

## Visual reference

![Stellar contract deployment screenshot](docs/contract-screenshot.png)

> If the image is not yet in this repo, place the screenshot file at `docs/contract-screenshot.png`.

## Quick startup

1. Install dependencies for client:
   ```bash
   cd client
   npm install
   npm run dev
   ```
2. Run contract tests:
   ```bash
   cd contract
   cargo test
   ```

## GitHub repo status

- Remote: `https://github.com/swetajha3/dAppSubManagement`
- Branch: `master` (tracking `origin/master`)
