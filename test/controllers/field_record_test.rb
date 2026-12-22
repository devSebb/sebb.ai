require "test_helper"

class FieldRecordTest < ActionDispatch::IntegrationTest
  test "the field record is a cacheable standalone page with its own preview" do
    get "/field-record"
    assert_response :success
    assert_nil response.headers["Set-Cookie"]
    assert_includes response.headers["Cache-Control"], "public"
    assert_select "title", text: "Sebastian Burke, forward deployed engineer: field record"
    assert_select "meta[name=description][content=?]", "I go inside your operation and ship the AI it runs on. " \
      "Five systems with their numbers, how I run agents, and how an engagement works."
    assert_select "link[rel=canonical][href=?]", "https://sebb.ai/field-record"
    assert_select "meta[property='og:image'][content=?]", "https://sebb.ai#{ActionController::Base.helpers.asset_path("og/field-record.jpg")}"
    assert_select "script[type='application/ld+json']" do |scripts|
      profile = JSON.parse(scripts.first.text)
      person = profile["mainEntity"]
      assert_equal %w[ProfilePage Person], [ profile["@type"], person["@type"] ]
      assert_equal "Sebastian Burke", person["name"]
    end
    assert_select "script[defer][src*='field_record']"
    assert_select "link[rel=stylesheet][href*='exhibition/field_record']"
    assert_select "body > a:first-child[href='#record']", text: "Skip to the record"
    assert_select "main#record h1 span", count: 4 do |lines|
      assert_equal [ "I go inside", "your operation", "and ship the", "AI it runs on." ], lines.map(&:text)
    end
    assert_select ".avail", text: "Available from January 2027", count: 2
  end

  test "results lead to evidence and the five cases end with Click" do
    get field_record_url
    %w[case-01 case-02 case-03 first-place].each do |id|
      assert_select ".results a[href=?]", "##{id}"
      assert_select "##{id}", count: 1
    end
    assert_select ".sheet article", count: 5
    assert_select "#case-01 a[href='https://showcase.noria-tech.com/en/plant']"
    assert_select "#case-04 a[href='https://showcase.noria-tech.com/en/procure']"
    assert_select "#case-05 h3", text: /clickmedia\.group/
    assert_select "#case-05 dd", text: "504 redirects"
    assert_select "#case-05 a[href='https://www.clickmedia.group']"
    assert_select "#case-05 a[href=?]", project_path("click"), text: "How it was built →"
    assert_select "#first-place a[href=?]", project_path("goal-diggers"), text: "How it was built →"
    %w[twitchmetrics hatchet papayal].each do |slug|
      assert_select ".shipped a[href=?]", project_path(slug), text: "How it was built →"
    end
    assert_select ".facts li", text: /order emails, production costs and fees/
  end

  test "the replay starts with 21 prepared orders, eight custom orders held and none released" do
    get field_record_url
    assert_select "[data-board]" do
      assert_select "[data-order]", count: 29 do |tokens|
        assert_equal (1..29).to_a, tokens.map { |token| token["data-order"].to_i }.sort
      end
      assert_select "[data-tray=verify] .held", count: 8 do |tokens|
        assert_equal [ 4, 7, 11, 12, 17, 20, 24, 27 ], tokens.map { |token| token["data-order"].to_i }
      end
      assert_select "[data-tray=prepare] .tok:not(.held)", count: 21
      assert_select "[data-tray=release] .tok", count: 0
      assert_select "[data-held-note]", text: "Held: custom orders."
      assert_select "[data-tally=reviewed]", text: "29"
      assert_select "[data-tally=ready]", text: "21"
      assert_select "[data-tally=held]", text: "8"
      assert_select ".no-js", text: "21 orders are waiting for a person to press Release."
      assert_select "button[type=button][data-release]", text: "Release 21 orders"
      assert_select "[data-release-line][role=status]", text: "A replay of that day. Pressing this ships nothing."
    end
  end

  test "the shift outcome and engagement schedule are readable before motion loads" do
    get field_record_url
    assert_select "[data-levers] .sr", count: 6 do |values|
      assert_equal [ "3 of 5", "5 of 5", "0 of 5", "0 of 5", "0 of 5", "0 of 5" ], values.map(&:text)
    end
    assert_select "[data-count='4962']", text: "4,962"
    assert_select "[data-count='-599']", text: "−$599"
    assert_select "[data-schedule][role=img][aria-label*='6 to 12 weeks']"
    assert_select ".steps li", count: 4
  end

  test "the field record links to email, booking and the rest of the site" do
    get field_record_url
    assert_select "[data-act] a[href='mailto:contact@sebb.ai']", text: "contact@sebb.ai", count: 2
    assert_select "[data-act] button[data-copy]", count: 2
    assert_select "[data-dock][inert] a[href='mailto:contact@sebb.ai']", text: "Email me"
    assert_select "a[href='https://www.noria-tech.com/en/book-demo']", count: 3
    assert_select "a[href^='https:']:not([target='_blank'][rel=noopener])", count: 0
    assert_select "header a[href=?]", root_path, text: "Portfolio"
    assert_select "footer a[href=?]", root_path
    assert_select "footer a[href=?]", resume_path
    assert_select "footer a[href='/#projects']"
    assert_select "footer a[href='tel:+15046359264']"
  end

  test "the menu, practice, resume and sitemap lead to the field record" do
    get root_url
    assert_select "[data-menu-link]", count: 7
    assert_select "[data-menu-link][href=?][data-turbo=false]", field_record_path, text: "Field record"
    assert_select "#practice a[data-door][data-door-color='#D6D6D2'][data-turbo=false][href=?]", field_record_path, text: "Read the field record"
    assert_select "#contact", text: /Available from January 2027/

    get resume_url
    assert_select ".cv-top p", text: "Austin, Texas · English and Spanish · Available from January 2027"
    assert_select ".cv-side a[href=?][data-turbo=false]", field_record_path, text: /The field record/

    get "/sitemap.xml"
    assert_includes response.body, "<loc>https://sebb.ai/field-record</loc><lastmod>"
  end
end
