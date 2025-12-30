const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DEX", function () {
  let dex, tokenA, tokenB;
  let owner, addr1, addr2;

  const toEth = ethers.utils.parseEther;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    tokenA = await MockERC20.deploy("Token A", "TKA");
    tokenB = await MockERC20.deploy("Token B", "TKB");

    const DEX = await ethers.getContractFactory("DEX");
    dex = await DEX.deploy(tokenA.address, tokenB.address);

    await tokenA.approve(dex.address, toEth("1000000"));
    await tokenB.approve(dex.address, toEth("1000000"));

    await tokenA.connect(addr1).mint(addr1.address, toEth("1000"));
    await tokenB.connect(addr1).mint(addr1.address, toEth("1000"));

    await tokenA.connect(addr1).approve(dex.address, toEth("1000"));
    await tokenB.connect(addr1).approve(dex.address, toEth("1000"));
  });

  /* ==================== Liquidity Management ==================== */

  describe("Liquidity Management", function () {
    it("should allow initial liquidity provision", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      const [rA, rB] = await dex.getReserves();
      expect(rA).to.equal(toEth("100"));
      expect(rB).to.equal(toEth("200"));
    });

    it("should mint LP tokens for first provider", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      expect(await dex.totalLiquidity()).to.be.gt(0);
    });

    it("should allow subsequent liquidity additions", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      await dex.connect(addr1).addLiquidity(toEth("50"), toEth("100"));
      expect(await dex.totalLiquidity()).to.be.gt(0);
    });

    it("should maintain price ratio on liquidity addition", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      await dex.connect(addr1).addLiquidity(toEth("50"), toEth("100"));
      expect(await dex.getPrice()).to.equal(2);
    });

    it("should allow partial liquidity removal", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      const lp = await dex.liquidity(owner.address);
      await dex.removeLiquidity(lp.div(2));
      const [rA] = await dex.getReserves();
      expect(rA).to.be.lt(toEth("100"));
    });

    it("should return correct amounts on full liquidity removal", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      const lp = await dex.liquidity(owner.address);
      await dex.removeLiquidity(lp);
      const [rA, rB] = await dex.getReserves();
      expect(rA).to.equal(0);
      expect(rB).to.equal(0);
    });

    it("should revert on zero liquidity addition", async function () {
      await expect(dex.addLiquidity(0, 0)).to.be.reverted;
    });

    it("should revert when removing more liquidity than owned", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      await expect(dex.connect(addr1).removeLiquidity(1)).to.be.reverted;
    });
  });

  /* ==================== Token Swaps ==================== */

  describe("Token Swaps", function () {
    beforeEach(async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
    });

    it("should swap token A for token B", async function () {
      await dex.swapAForB(toEth("10"));
      const [rA, rB] = await dex.getReserves();
      expect(rA).to.be.gt(toEth("100"));
      expect(rB).to.be.lt(toEth("200"));
    });

    it("should swap token B for token A", async function () {
      await dex.swapBForA(toEth("10"));
      const [rA] = await dex.getReserves();
      expect(rA).to.be.lt(toEth("100"));
    });

    it("should calculate output amount with fee", async function () {
      const out = await dex.getAmountOut(
        toEth("10"),
        toEth("100"),
        toEth("200")
      );
      expect(out).to.be.gt(0);
    });

    it("should update reserves after swap", async function () {
      await dex.swapAForB(toEth("5"));
      const [rA] = await dex.getReserves();
      expect(rA).to.be.gt(toEth("100"));
    });

    it("should increase k after swap due to fees", async function () {
      const [rA1, rB1] = await dex.getReserves();
      const k1 = rA1.mul(rB1);
      await dex.swapAForB(toEth("10"));
      const [rA2, rB2] = await dex.getReserves();
      const k2 = rA2.mul(rB2);
      expect(k2).to.be.gt(k1);
    });

    it("should revert on zero swap amount", async function () {
      await expect(dex.swapAForB(0)).to.be.reverted;
    });

    it("should handle large swaps with high price impact", async function () {
      await dex.swapAForB(toEth("80"));
      expect(await dex.getPrice()).to.be.lt(2);
    });

    it("should handle multiple consecutive swaps", async function () {
      await dex.swapAForB(toEth("5"));
      await dex.swapAForB(toEth("5"));
      await dex.swapAForB(toEth("5"));
      const [rA] = await dex.getReserves();
      expect(rA).to.be.gt(toEth("100"));
    });
    it("should allow very large swaps but return very small output", async function () {
  const [rA1, rB1] = await dex.getReserves();

  await dex.swapAForB(toEth("100000"));

  const [rA2, rB2] = await dex.getReserves();

  // Reserve A increases a lot
  expect(rA2).to.be.gt(rA1);

  // Reserve B decreases but never reaches zero
  expect(rB2).to.be.gt(0);
});

   
  });

  /* ==================== Price Calculations ==================== */

  describe("Price Calculations", function () {
    it("should return correct initial price", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      expect(await dex.getPrice()).to.equal(2);
    });

    it("should update price after swaps", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      await dex.swapAForB(toEth("10"));
      expect(await dex.getPrice()).to.not.equal(2);
    });

    it("should return zero price if reserves are empty", async function () {
      expect(await dex.getPrice()).to.equal(0);
    });
  });

  /* ==================== Fee Distribution ==================== */

  describe("Fee Distribution", function () {
    it("should accumulate fees for liquidity providers", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      await dex.swapAForB(toEth("10"));
      expect(await dex.liquidity(owner.address)).to.be.gt(0);
    });

    it("should distribute fees proportionally to LP share", async function () {
      await dex.addLiquidity(toEth("100"), toEth("200"));
      await dex.connect(addr1).addLiquidity(toEth("50"), toEth("100"));
      await dex.swapAForB(toEth("10"));
      const lp1 = await dex.liquidity(owner.address);
      const lp2 = await dex.liquidity(addr1.address);
      expect(lp1).to.be.gt(lp2);
    });
  });

  /* ==================== Events ==================== */

  describe("Events", function () {
    it("should emit LiquidityAdded event", async function () {
      await expect(
        dex.addLiquidity(toEth("10"), toEth("20"))
      ).to.emit(dex, "LiquidityAdded");
    });

    it("should emit LiquidityRemoved event", async function () {
      await dex.addLiquidity(toEth("10"), toEth("20"));
      const lp = await dex.liquidity(owner.address);
      await expect(
        dex.removeLiquidity(lp)
      ).to.emit(dex, "LiquidityRemoved");
    });

    it("should emit Swap event", async function () {
      await dex.addLiquidity(toEth("10"), toEth("20"));
      await expect(
        dex.swapAForB(toEth("1"))
      ).to.emit(dex, "Swap");
    });
  });
});
