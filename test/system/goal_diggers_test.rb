require "application_system_test_case"

class GoalDiggersTest < ApplicationSystemTestCase
  test "the film embed advances to the next recording without visible controls or banner" do
    visit project_film_path(name: "goal-diggers")

    assert_selector ".film.run .scene.on[data-title='Goal Diggers']"
    assert_no_selector ".film-ui, .gd-banner"
    assert_selector ".film.run .scene.on[data-title='You set the pay'] .gd-clip", wait: 12 do |clip|
      clip.evaluate_script("!this.paused && this.currentTime > 0")
    end
  end

  test "pausing the room film stops the recording and chapter clock" do
    visit project_path(name: "goal-diggers")
    scroll_to find(".film"), align: :center
    assert_selector ".film.run .scene.on .gd-clip", wait: 5 do |clip|
      clip.evaluate_script("!this.paused && this.currentTime > 0")
    end

    find("button[aria-label='Pause film']").click

    assert_selector ".film:not(.run) button[aria-label='Play film']"
    assert_selector ".scene.on .gd-clip" do |clip|
      clip.evaluate_script("this.paused")
    end
    assert_selector ".film-chap.on i", visible: :all do |bar|
      bar.evaluate_script("getComputedStyle(this).animationPlayState === 'paused'")
    end
  end
end
