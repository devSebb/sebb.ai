require "application_system_test_case"

class FieldRecordSystemTest < ApplicationSystemTestCase
  setup do
    @browser = page.driver.browser
    @browser.execute_cdp("Network.enable")
    @browser.execute_cdp("Network.setCacheDisabled", cacheDisabled: true)
    motion_preference "no-preference"
  end

  test "keyboard release and replay work without the animation CDN" do
    visit_record
    assert_prepared
    button = find("[data-release]")
    button.send_keys(:enter)

    assert_selector "[data-tray=release] .tok", count: 21, wait: 5
    assert_selector "[data-tray=verify] .tok.held", count: 8
    assert_no_selector "[data-tray=prepare] .tok"
    assert_selector "[data-release-line]", text: /Released by you at \d\d:\d\d\. 8 custom orders are still held\./
    assert_selector "[data-release]:focus", text: /Run the day again/i

    button.send_keys(:space)
    assert_prepared
    assert_selector "[data-release]:focus", text: /Release 21 orders/i
    assert_selector "[data-release-line]", text: "A replay of that day. Pressing this ships nothing."
  end

  test "switching to reduced motion preserves release and settles a running replay" do
    visit_record
    button = find("[data-release]")
    button.send_keys(:enter)
    motion_preference "reduce"
    assert_selector "[data-tray=release] .tok", count: 21
    assert_selector "[data-tray=verify] .tok.held", count: 8

    motion_preference "no-preference"
    button.send_keys(:enter)
    assert_selector ".stage-read.is-source"
    motion_preference "reduce"
    assert_no_selector "[data-board] .is-source", wait: 1
    assert_prepared
  end

  test "blocked local script and fonts leave readable content and no dead controls" do
    motion_preference "reduce"
    visit_record "*/assets/field_record*.js*"
    assert_selector ".no-js", text: "21 orders are waiting for a person to press Release."
    assert_no_selector "[data-copy], [data-release], [data-dock]", visible: true
    assert_selector ".hero a[href='mailto:contact@sebb.ai']", text: "contact@sebb.ai"
    assert_prepared

    [ 1440, 360 ].each do |width|
      @browser.execute_cdp("Emulation.setDeviceMetricsOverride", width: width, height: 844, deviceScaleFactor: 1, mobile: false)
      assert_selector ".poster span", text: /your operation/i
      assert page.evaluate_script(<<~JS), "Text overflow at #{width}px without Google Fonts"
        Array.from(document.querySelectorAll("html, .poster span, .case-text, .shipped li, .close-title"))
          .every(el => el.scrollWidth <= el.clientWidth + 1)
      JS
    end
  end

  private

  def visit_record(*extra_blocks)
    blocked = [ "*cdnjs.cloudflare.com/*", "*fonts.googleapis.com/*", "*fonts.gstatic.com/*", *extra_blocks ]
    @browser.execute_cdp("Network.setBlockedURLs", urls: blocked)
    visit field_record_path
  end

  def motion_preference(value)
    @browser.execute_cdp("Emulation.setEmulatedMedia", features: [ { name: "prefers-reduced-motion", value: value } ])
  end

  def assert_prepared
    assert_selector "[data-tray=prepare] .tok", count: 21, wait: 6
    assert_selector "[data-tray=verify] .tok.held", count: 8
    assert_no_selector "[data-tray=release] .tok"
  end
end
