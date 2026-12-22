require "application_system_test_case"

# The home page is lit by the real sun over Austin. These hold the arithmetic and the promises around it.
class LightTest < ApplicationSystemTestCase
  # Calculated with NOAA's equations: date => [ sunrise, sunset, highest angle ]
  SUN = {
    "2026-12-21" => [ "07:23", "17:35", 36.3 ],
    "2027-03-20" => [ "07:35", "19:42", 59.8 ],
    "2027-06-21" => [ "06:30", "20:36", 83.2 ],
    "2027-09-22" => [ "07:19", "19:28", 59.8 ]
  }.freeze

  # Only the first browser of a run gets the size above; later ones open small enough to count as a phone on its side
  setup do
    @browser = page.driver.browser
    page.current_window.resize_to(1400, 1000)
  end

  test "the sun rises, sets and peaks when it does in Austin" do
    visit root_path(t: "12:00")
    SUN.each do |date, (rise, set, highest)|
      sun = page.evaluate_script(<<~JS)
        (() => {
          const t = Sun.sunTimes(new Date("#{date}T18:00:00Z"));
          return [Sun.clock(t.rise).minute, Sun.clock(t.set).minute, Sun.sunAt(t.noon).elevation];
        })()
      JS
      assert_in_delta minutes(rise), sun[0], 2, "sunrise on #{date}"
      assert_in_delta minutes(set), sun[1], 2, "sunset on #{date}"
      assert_in_delta highest, sun[2], 0.5, "highest sun on #{date}"
    end
  end

  test "a different room lights the wall each night, and never the same one on the same weekday twice running" do
    visit root_path(t: "12:00")
    nights = page.evaluate_script("Array.from({ length: 28 }, (_, i) => Sun.roomFor(new Date(Date.UTC(2026, 11, 22 + i, 3))))")
    assert_equal 5, nights.first, "TwitchMetrics lights the night of 21 December 2026"
    nights.each_cons(7) { |week| assert_operator week.uniq.size, :>=, 6 }
    nights.each_cons(8) { |week| assert_not_equal week.first, week.last }
    before_dawn = page.evaluate_script("Sun.roomFor(new Date('2026-12-22T11:00:00Z'))")
    assert_equal 5, before_dawn, "before dawn it is still last night's room"
  end

  test "the day can be dragged from the keyboard, and let go again" do
    visit root_path(t: "12:30", d: "2026-12-21") # each night has its own room
    track = find("[data-wall-day]")
    assert_selector "[data-wall-status]", text: "Austin 12:30. The sun is 36° up."
    assert_no_selector "[data-wall-now]"

    track.send_keys(:arrow_right)
    assert_selector "[data-wall-status]", text: "Austin 12:40."
    track.send_keys(:page_down)
    assert_selector "[data-wall-status]", text: "Austin 11:40."
    assert_match(/\A11:40, sun \d+ degrees up\z/, track["aria-valuetext"])

    6.times { track.send_keys(:page_up) }
    4.times { track.send_keys(:page_up) }
    assert_selector "[data-wall-status]", text: "Austin 21:40. The sun is down. TwitchMetrics is lighting the wall."

    click_button "Back to now"
    assert_selector "[data-wall-status]", text: "Austin 12:30."
    assert_no_selector "[data-wall-now]"
  end

  test "without WebGL the page is plain, complete and still tells the time" do
    script = @browser.execute_cdp("Page.addScriptToEvaluateOnNewDocument", source: <<~JS)
      for (const type of [HTMLCanvasElement, window.OffscreenCanvas].filter(Boolean)) type.prototype.getContext = () => null;
    JS
    visit root_path(t: "12:30")
    assert_selector "h1", text: "devSebb"
    assert_no_selector ".wall.is-lit"
    assert_not_equal "rgba(0, 0, 0, 0)", page.evaluate_script("getComputedStyle(document.querySelector('[data-wall-letters]')).color")
    find("[data-wall-day]").send_keys(:page_up)
    assert_selector "[data-wall-status]", text: "Austin 13:30."
    assert_selector "[data-light-next]", text: /lights the wall, from|takes over again at/
  ensure
    @browser.execute_cdp("Page.removeScriptToEvaluateOnNewDocument", identifier: script["identifier"]) if script
  end

  test "reduced motion shows one still picture of the right light" do
    @browser.execute_cdp("Emulation.setEmulatedMedia", features: [ { name: "prefers-reduced-motion", value: "reduce" } ])
    script = @browser.execute_cdp("Page.addScriptToEvaluateOnNewDocument", source: <<~JS)
      window.__draws = 0;
      const draw = WebGL2RenderingContext.prototype.drawArrays;
      WebGL2RenderingContext.prototype.drawArrays = function (...args) { window.__draws++; return draw.apply(this, args); };
    JS
    visit root_path
    assert_selector ".wall.is-live"
    sleep 1.5
    settled = page.evaluate_script("window.__draws")
    page.execute_script("window.dispatchEvent(new PointerEvent('pointermove', { clientX: 300, clientY: 300 }))")
    sleep 1
    assert_operator settled, :<=, 6, "no opening sweep"
    assert_equal settled, page.evaluate_script("window.__draws"), "nothing keeps drawing"
  ensure
    @browser.execute_cdp("Page.removeScriptToEvaluateOnNewDocument", identifier: script["identifier"]) if script
    @browser.execute_cdp("Emulation.setEmulatedMedia", features: [])
  end

  test "after the opening sweep, tonight's room is really lighting the wall" do
    script = @browser.execute_cdp("Page.addScriptToEvaluateOnNewDocument", source: <<~JS)
      localStorage.clear();
      const Real = Date, ahead = new Real("2026-12-22T03:00:00Z") - Real.now(); // 21:00 in Austin
      window.Date = class extends Real {
        constructor(...args) { if (args.length) super(...args); else super(Real.now() + ahead); }
        static now() { return Real.now() + ahead; }
      };
    JS
    visit root_path
    assert_selector ".wall.is-lit .door.is-lead[data-slug='twitchmetrics']", wait: 8
    assert_selector "[data-wall-status]", text: /Austin 21:0\d\. The sun is down\. TwitchMetrics is lighting the wall\./, wait: 8
    assert_no_selector "html.is-opening, html.is-dropping", wait: 10
    60.times { page.evaluate_script("__wall.state.on[5] > 0.9") ? break : sleep(0.2) }
    sleep 1
    assert_operator page.evaluate_script("__wall.state.on[5]"), :>, 0.9
  ensure
    @browser.execute_cdp("Page.removeScriptToEvaluateOnNewDocument", identifier: script["identifier"]) if script
  end

  test "the seven doors open the first visit, then step aside for the rest of it" do
    visit root_path(t: "21:00") # the first request compiles the scripts, which can take longer than the opening waits
    assert_selector ".wall.is-lit"
    visit root_path
    assert page.evaluate_script("!!document.querySelector('.letters span') && sessionStorage.getItem('sebb:opened') === null"), "the opening plays"
    assert_no_selector "html.is-opening, html.is-dropping", wait: 10
    assert_equal "1", page.evaluate_script("sessionStorage.getItem('sebb:opened')")
    assert_equal "none", page.evaluate_script("getComputedStyle(document.querySelector('.letters')).display")
    assert_operator page.evaluate_script("document.querySelector('.door').getBoundingClientRect().top / innerHeight"), :>, 0.5, "doors rest on the floor"

    visit root_path
    assert_no_selector "html.is-opening", wait: 0
  end

  test "a key skips the opening without scrolling the page" do
    visit root_path(t: "21:00")
    assert_selector ".wall.is-lit"
    visit root_path
    page.send_keys(:space)
    assert_no_selector "html.is-opening, html.is-dropping", wait: 5
    assert_equal 0, page.evaluate_script("Math.round(scrollY)")
  end

  test "the doors rise with the scroll and uncover the collection" do
    visit root_path(t: "21:00")
    assert_selector ".wall.is-lit"
    page.execute_script("scrollTo({ top: innerHeight * 0.8, behavior: 'instant' })")
    sleep 0.6
    tops = page.evaluate_script("Array.from(document.querySelectorAll('.door'), (door) => Math.round(door.getBoundingClientRect().top))")
    assert_equal [ 0 ], tops.uniq, "every door fills the screen"

    page.execute_script("scrollTo({ top: 0, behavior: 'instant' })")
    sleep 0.3
    page.execute_script("document.querySelector('a[href*=\"#projects\"]').click()")
    sleep 2.5
    assert_in_delta 0, page.evaluate_script("document.querySelector('#projects').getBoundingClientRect().top"), 4
    assert_operator page.evaluate_script("document.querySelector('.door').getBoundingClientRect().bottom"), :<=, 1
    assert page.evaluate_script("!!document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('#projects')"), "nothing invisible covers the collection"
  end

  test "Tab reaches every door without moving the page" do
    visit root_path(t: "21:00")
    assert_selector ".wall.is-lit"
    find("[data-wall-day]").send_keys(:tab)
    7.times do |index|
      sleep 0.15
      assert_equal [ index, 0 ], page.evaluate_script("[Array.from(document.querySelectorAll('.door')).indexOf(document.activeElement), Math.round(scrollY)]")
      page.send_keys(:tab)
    end
  end

  test "reduced motion skips the opening and the rising doors" do
    @browser.execute_cdp("Emulation.setEmulatedMedia", features: [ { name: "prefers-reduced-motion", value: "reduce" } ])
    visit root_path
    assert_no_selector "html.is-opening", wait: 0
    assert_equal 0, page.evaluate_script("document.querySelector('[data-entrance]').offsetHeight - document.querySelector('.wall').offsetHeight")
  ensure
    @browser.execute_cdp("Emulation.setEmulatedMedia", features: [])
  end

  test "the drawing of days counts from the first one to today" do
    visit root_path(t: "12:30")
    days = (Time.now.in_time_zone("America/Chicago").to_date - Date.new(2024, 4, 1)).to_i
    shown = page.evaluate_script("document.querySelector('[data-days]').textContent").delete(",").to_i
    assert_in_delta days, shown, 1
  end

  test "nothing is wider than the narrowest phone" do
    @browser.execute_cdp("Emulation.setDeviceMetricsOverride", width: 320, height: 640, deviceScaleFactor: 1, mobile: true)
    # A phone widens its viewport to fit whatever sticks out, so that is what to measure
    [ root_path(t: "21:00"), resume_path, hire_path, *Portfolio::Content.cases.map { |item| work_path(item[:slug]) } ].each do |path|
      visit path
      assert_equal 320, page.evaluate_script("window.innerWidth"), path
    end
  ensure
    @browser.execute_cdp("Emulation.clearDeviceMetricsOverride")
  end

  test "Alias keeps its drawn A on the wall and in the collection, by day and by night" do
    %w[12:30 21:00].each do |time|
      visit root_path(t: time)
      assert_selector ".wall.is-live"
      sleep 0.4 # the light is shared with the page a moment after it is worked out
      colours = page.evaluate_script("Array.from(document.querySelectorAll('.wm-a'), (a) => getComputedStyle(a).backgroundColor)")
      assert_not_empty colours
      assert_not_includes colours, "rgba(0, 0, 0, 0)", "the A is invisible at #{time}"
    end
  end

  test "the menu keeps the keyboard inside it and gives it back" do
    visit root_path(t: "12:30")
    click_button "Menu"
    assert_selector "[data-menu-link]", count: 7
    assert_equal "Home", page.evaluate_script("document.activeElement.textContent")
    find("[data-nav-toggle]").send_keys(%i[shift tab])
    assert_equal "X", page.evaluate_script("document.activeElement.textContent")
    page.send_keys(:escape)
    assert_no_selector "[data-menu-link]"
    assert_selector "[data-nav-toggle]:focus", text: "Menu"
  end

  private

  def minutes(time)
    hours, mins = time.split(":").map(&:to_i)
    (hours * 60) + mins
  end
end
