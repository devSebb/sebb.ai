require "application_system_test_case"

# The small working models on the case pages, the hire page and the home page.
# Motion is reduced here, so each one shows its result at once.
class WorkTest < ApplicationSystemTestCase
  setup do
    @browser = page.driver.browser
    page.current_window.resize_to(1400, 1000)
    @browser.execute_cdp("Emulation.setEmulatedMedia", features: [ { name: "prefers-reduced-motion", value: "reduce" } ])
  end

  test "stopping a machine re-plans the factory, and order of arrival is worse than the plan" do
    visit work_path("factory-production-scheduling")
    assert_selector ".model-read", text: "12 of 12 on time."
    click_button "Press"
    assert_selector ".model-read", text: /Press stops for a day\. \d+ steps moved\. 8 of 12 on time\./
    click_button "Press"
    click_button "First come, first served"
    assert_selector ".model-read", text: "7 of 12 on time."
  end

  test "more phone lines reach more people" do
    visit work_path("collections-voice-agent")
    slider = find("[data-lines]")
    one = slider["aria-valuetext"][/(\d+) conversations/, 1].to_i
    page.execute_script("arguments[0].value = 24; arguments[0].dispatchEvent(new Event('input', { bubbles: true }))", slider)
    assert_selector "[data-count]", text: "24"
    assert_operator slider["aria-valuetext"][/(\d+) conversations/, 1].to_i, :>, one * 10
  end

  test "correcting an invoice corrects the deal, and one without a deal waits" do
    visit work_path("netsuite-hubspot-sync")
    find("[data-row='1042']").click
    assert_selector ".model-read", text: "Brightwater now reads $21,060 on both sides."
    assert_selector ".plate.is-deal.is-chosen", text: "$21,060"
    find("[data-row='1046']").click
    assert_selector ".model-read", text: "No clear deal, so it doesn't guess."
    click_button "What needs a person?"
    assert_selector ".model-read", text: "One line, $3,300."
  end

  test "the order agent ends its day as the real one did, and each rule shows what it is for" do
    visit work_path("order-preparation-agent")
    assert_selector ".model.is-drawn"
    page.execute_script("document.querySelector('[data-line]').scrollIntoView({ block: 'center' })")
    assert_selector ".model-read", text: "21 prepared, 8 held with a reason."
    click_button "Release the 21 orders"
    assert_selector ".model-read", text: "Released by a person."
    find("[data-rule=once]").click
    assert_selector ".model-read", text: "21 customers would get two."
    find("[data-rule=once]").click
    find("[data-rule=release]").click
    assert_selector ".model-read", text: "21 sent to print, and nobody looked."
    find("[data-rule=release]").click
    find("[data-rule=verify]").click
    assert_selector ".model-read", text: "29 prepared, none held."
  end

  test "the hire page works out the hours two cities share" do
    visit hire_path
    select "New York", from: "You are in"
    assert_selector ".model-read", text: "We share 8 working hours: 10:00 to 18:00 for you."
    select "Tokyo", from: "You are in"
    assert_selector ".model-read", text: "Our working days don't touch."
    select "Austin", from: "You are in"
    assert_selector ".model-read", text: "Same city, same sun."
  end

  test "each commit of the evening can be read with the keyboard" do
    visit root_path(t: "12:30")
    page.execute_script("document.querySelectorAll('[data-post]')[3].focus()")
    assert_selector ".evening .model-read", text: "18:56. Version 1: a live 3D town, the engine and the leaderboard. 3,481 lines."
  end

  test "without a script the words stay and the empty models go" do
    @browser.execute_cdp("Emulation.setScriptExecutionDisabled", value: true)
    visit work_path("order-preparation-agent")
    assert_selector "h2", text: "The rules it can't break"
    assert_no_selector ".model"
    visit hire_path
    assert_selector "h3", text: "What does it cost?"
    assert_no_selector ".model"
  end

  test "the windows onto the systems sort themselves, and lead to their pages" do
    visit hire_path
    assert_selector ".case-links a", count: 4
    settled = "getComputedStyle(document.querySelector('.case-links li:first-child .job-bar:nth-of-type(2)')).transform"
    assert_not_equal "none", page.evaluate_script(settled)
    first(".case-links a").hover
    assert_eventually { [ "none", "matrix(1, 0, 0, 1, 0, 0)" ].include?(page.evaluate_script(settled)) }
    first(".case-links a").click
    assert_current_path "/work/factory-production-scheduling"
    assert_selector ".model.is-drawn"
  end

  test "one room opens into the next, in the next one's colour" do
    visit project_path("alias")
    find(".room-door").click # this file asks for less motion, so the next room simply opens
    assert_current_path "/projects/papayal"

    @browser.execute_cdp("Emulation.setEmulatedMedia", features: [ { name: "prefers-reduced-motion", value: "no-preference" } ])
    visit project_path("alias")
    # The colour is gone again within half a second, so the page takes a note of it
    page.execute_script("addEventListener('click', () => sessionStorage.setItem('flood', document.querySelector('.door-flood').style.background))")
    find(".room-door").click
    assert_current_path "/projects/papayal"
    assert_equal "rgb(13, 47, 50)", page.evaluate_script("sessionStorage.getItem('flood')")
    assert_no_selector ".door-flood", visible: :all
    grounds = page.evaluate_script("['.room-page', '.room-credit', '#papayal'].map((s) => getComputedStyle(document.querySelector(s)).backgroundColor)")
    assert_equal [ "rgb(13, 47, 50)" ], grounds.uniq
  end

  test "a link to a section opens there, not at the top" do
    visit project_path("alias")
    find(".room-nav .brand").click
    assert_selector "#projects"
    assert_in_delta 0, page.evaluate_script("document.querySelector('#projects').getBoundingClientRect().top"), 4
  end

  private

  def assert_eventually(limit = 4)
    deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + limit
    sleep 0.05 until (held = yield) || Process.clock_gettime(Process::CLOCK_MONOTONIC) > deadline
    assert held
  end
end
