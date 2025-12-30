DEX AMM Project
Overview

This project implements a simplified Decentralized Exchange (DEX) using an Automated Market Maker (AMM) model inspired by Uniswap V2.
It enables permissionless token swaps without order books by using liquidity pools and the constant product formula.

The DEX allows users to:

Provide liquidity and earn fees

Remove liquidity proportionally

Swap between two ERC-20 tokens

Benefit from a 0.3% trading fee distributed to liquidity providers

The entire system is fully tested, Dockerized, and production-ready for evaluation.

Features

Initial and subsequent liquidity provision

Liquidity removal using LP share calculation

Token swaps using constant product formula (x * y = k)

0.3% trading fee retained in the pool

Liquidity Provider (LP) accounting

Event emission for all major actions

Extensive test coverage (25+ tests)

Docker-based execution environment

Architecture
Smart Contracts

DEX.sol

Core AMM logic

Liquidity management

Swap execution

Fee handling

MockERC20.sol

ERC-20 token used for testing

Mintable for test scenarios

Design Decisions

Single trading pair for simplicity

Integrated LP accounting instead of a separate LP token contract

Solidity ^0.8.x for built-in overflow protection

SafeERC20 for secure token transfers

ReentrancyGuard for security

Mathematical Implementation
Constant Product Formula

The AMM follows:

x * y = k


Where:

x = reserve of token A

y = reserve of token B

k = constant

After each swap, k never decreases due to fee retention.

Fee Calculation (0.3%)

For swaps:

amountInWithFee = amountIn * 997
numerator = amountInWithFee * reserveOut
denominator = (reserveIn * 1000) + amountInWithFee
amountOut = numerator / denominator


This ensures:

0.3% fee stays in the pool

Liquidity providers earn over time

Pool value grows gradually

LP Token Minting
Initial Liquidity Provider
liquidityMinted = sqrt(amountA * amountB)

Subsequent Liquidity Providers

Liquidity must match the existing ratio:

amountB = (amountA * reserveB) / reserveA
liquidityMinted = (amountA * totalLiquidity) / reserveA

Liquidity Removal

Withdrawals are proportional:

amountA = (liquidityBurned * reserveA) / totalLiquidity
amountB = (liquidityBurned * reserveB) / totalLiquidity

Setup Instructions
Prerequisites

Docker

Docker Compose

Git

Installation

Clone the repository:

git clone <your-repo-url>
cd dex-amm


Start Docker:

docker-compose up -d


Compile contracts:

docker-compose exec app npm run compile


Run tests:

docker-compose exec app npm test


Run coverage:

docker-compose exec app npm run coverage


Stop Docker:

docker-compose down

Running Tests Locally (without Docker)
npm install
npm run compile
npm test

Test Coverage

25+ automated test cases

Covers:

Liquidity management

Swaps

Fee accumulation

Price updates

Events

Edge cases

Coverage:

Statements: ~97%

Functions: 100%

Lines: ~98%

Security Considerations

Reentrancy protection using ReentrancyGuard

Safe token transfers via SafeERC20

Input validation for all public functions

Solidity 0.8+ overflow checks

No external price oracles (pure AMM pricing)

Known Limitations

Supports only a single trading pair

No slippage protection (minAmountOut)

No deadline parameter for swaps

No flash swaps

No multi-pair factory

These are intentionally omitted to keep the implementation focused and clear.

Conclusion

This project demonstrates a complete AMM-based DEX implementation with:

Correct mathematical modeling

Secure smart contract design

High test coverage

Fully Dockerized execution

It provides a strong foundation for understanding modern DeFi protocols and AMM mechanics.