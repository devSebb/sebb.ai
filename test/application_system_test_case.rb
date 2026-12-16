require "test_helper"

class ApplicationSystemTestCase < ActionDispatch::SystemTestCase
  driven_by :selenium, using: :headless_chrome, screen_size: [ 1400, 1400 ]

  # Isolate each test: Chrome 159 rejects Capybara 3.40's wildcard storage reset.
  def teardown
    page.driver.quit
  ensure
    super
  end
end
