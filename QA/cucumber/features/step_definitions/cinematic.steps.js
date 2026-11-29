import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { By, until } from "selenium-webdriver";

Given("I open the Cinematic Eye home page", async function () {
  await this.driver.get(this.baseUrl);
  await this.driver.wait(
    until.elementLocated(By.css(".hero-title")),
    10000
  );
});

When("I click Explore Portfolio", async function () {
  await this.driver.findElement(By.css(".hero-btn-primary")).click();
});

Then("the portfolio work section is visible", async function () {
  await this.driver.wait(until.urlContains("#work"), 10000);
  const workSection = await this.driver.findElement(By.id("work"));
  assert.equal(await workSection.isDisplayed(), true);
});

Given("I open the booking page", async function () {
  await this.driver.get(`${this.baseUrl}/booking`);
  await this.driver.wait(
    until.elementLocated(By.css(".booking-title")),
    10000
  );
});

When("I choose the {string} session", async function (sessionName) {
  const sessionButton = this.driver.findElement(
    By.xpath(
      `//button[contains(@class, 'session-chip') and normalize-space(.)='${sessionName}']`
    )
  );
  await sessionButton.click();
});

Then("the booking summary shows {string}", async function (sessionName) {
  const summaryValue = await this.driver.wait(async () => {
    const value = await this.driver
      .findElement(By.css(".summary-line .v"))
      .getText();
    return value === sessionName ? value : false;
  }, 5000);

  assert.equal(summaryValue, sessionName);
});

When("I request an OTP without entering an email address", async function () {
  const sendOtpButton = await this.driver.findElement(By.css(".otp-send-btn"));

  await this.driver.executeScript(
    "arguments[0].scrollIntoView({block: 'center', behavior: 'instant'});",
    sendOtpButton
  );

  await sendOtpButton.click();
});

Then("the email validation message is displayed", async function () {
  const errorMessage = await this.driver.wait(
    until.elementLocated(By.css(".otp-error-msg")),
    5000
  );

  assert.equal(
    (await errorMessage.getText()).trim(),
    "Please enter your email address first."
  );
});

Given("I open the login page", async function () {
  await this.driver.get(`${this.baseUrl}/login`);
  await this.driver.wait(
    until.elementLocated(By.css(".login-heading")),
    10000
  );
});

Then("the login heading is visible", async function () {
  const heading = await this.driver.findElement(By.css(".login-heading"));
  assert.equal(await heading.isDisplayed(), true);
});

Then("the email and password fields are displayed", async function () {
  const emailInput = await this.driver.findElement(By.id("email"));
  const passwordInput = await this.driver.findElement(By.id("password"));
  assert.equal(await emailInput.isDisplayed(), true);
  assert.equal(await passwordInput.isDisplayed(), true);
});

Given("I am not logged in", async function () {
  await this.driver.get(this.baseUrl);
  await this.driver.manage().deleteAllCookies();
});

When("I navigate directly to the admin dashboard", async function () {
  await this.driver.get(`${this.baseUrl}/admin`);
});

Then("I am redirected to the login page", async function () {
  await this.driver.wait(until.urlContains("/login"), 10000);
  const currentUrl = await this.driver.getCurrentUrl();
  assert.ok(currentUrl.includes("/login"), `Expected URL to contain /login, got ${currentUrl}`);
});
