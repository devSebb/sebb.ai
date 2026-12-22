require "test_helper"

class PagesControllerTest < ActionDispatch::IntegrationTest
  test "home renders the collection, the about section and the contact form" do
    get root_url
    assert_response :success
    assert_select "#projects [data-reel-item]", count: Portfolio::Content.projects.size
    assert_select "#about"
    assert_select "#contact"
    assert_select "link[rel=canonical][href=?]", "https://sebb.ai/"
    assert_select "script[type='application/ld+json']"
  end

  test "home says who, what and where in its heading, and shows how the agents work" do
    get root_url
    assert_select "h1", text: /Sebastian Burke, forward deployed engineer in Austin, Texas\.\s+devSebb/
    evening = Portfolio::Content.agents[:evening]
    assert_select "#agents [data-post]", count: evening[:commits].size
    assert_select "#agents h3", text: "OpenCode"
    assert_select "#agents h3", text: "Hermes Agent"
    Portfolio::Content.cases.each { |item| assert_select "#practice a[href=?]", "/work/#{item[:slug]}" }
  end

  test "resume shows every job and project on one sheet, and offers the PDF" do
    get resume_url
    assert_response :success

    resume = Portfolio::Content.resume
    assert_select ".cv", text: /#{Regexp.escape(resume[:summary])}/
    assert_select ".cv h2", text: "Skills"
    (resume[:experience] + resume[:projects]).each { |entry| assert_select ".cv h3", text: /#{Regexp.escape(entry[:title])}/ }
    assert_select "a[href='/resume.pdf']"

    get "/resume.pdf"
    assert_equal "application/pdf", response.media_type
    assert_equal "noindex", response.headers["X-Robots-Tag"]
    assert_match(/\A%PDF/, response.body.b)
  end

  test "every system has its own page, with its words in the HTML and its own metadata" do
    Portfolio::Content.cases.each do |item|
      get work_url(item[:slug])
      assert_response :success, item[:slug]
      assert_select "h1", count: 1, text: item[:title]
      assert_select "meta[name=description][content=?]", item[:description]
      assert_select "link[rel=canonical][href=?]", "https://sebb.ai/work/#{item[:slug]}"
      assert_select "meta[property='og:image'][content*=?]", "work-#{item[:slug]}"
      assert_select "[data-figure=?]", item[:figure]
      item[:sections].each { |section| assert_select "h2", text: section[:title] }
      assert_select ".case-links a", count: Portfolio::Content.cases.size - 1
      data = JSON.parse(css_select("script[type='application/ld+json']").first.text)
      assert_equal [ "Article", "https://sebb.ai/#sebastian-burke" ], [ data["@type"], data["author"]["@id"] ]
    end
    get "/work/missing"
    assert_response :not_found
    get "/work"
    assert_redirected_to "/hire#systems"
  end

  test "the hire page answers the questions, links the systems and names no price" do
    get hire_url
    assert_response :success
    hire = Portfolio::Content.hire
    assert_select "h1", count: 1, text: "Forward deployed engineer for hire in Austin, Texas"
    hire[:questions].each { |question, answer| assert_select ".point", text: /#{Regexp.escape(question)}\s*#{Regexp.escape(answer)}/ }
    assert_select "#systems a[href^='/work/']", count: Portfolio::Content.cases.size
    assert_select "a[href=?]", hire[:book]
    assert_no_match(/\$\d|per hour|a day rate/i, css_select("main").text)
  end

  test "nothing on the site claims more than was built" do
    pages = [ root_url, resume_url, hire_url, field_record_url, *Portfolio::Content.cases.map { |item| work_url(item[:slug]) }, *Portfolio::Content.projects.map { |project| project_url(name: project[:slug]) } ]
    pages.each do |url|
      get url
      assert_no_match(/two-way|launching december|replaced a plastics/i, response.body, url)
    end
  end

  test "the icons the pages point at are there" do
    get root_url
    icons = css_select("link[rel=icon], link[rel='apple-touch-icon']").map { |link| link["href"] }
    get project_url(name: "papayal")
    icons += css_select("link[rel=icon]").map { |link| link["href"] }
    assert_includes icons, "/icons/papayal.svg"
    icons.uniq.each { |path| assert Rails.public_path.join(path.delete_prefix("/").split("?").first).file?, path }
  end

  test "each room's number follows its place in the content file" do
    Portfolio::Content.projects.each.with_index(1) do |project, position|
      get project_url(name: project[:slug])
      assert_select ".kicker", text: /\ANº #{format("%03d", position)} ·/
    end
  end

  test "Goal Diggers is room 02 of 07" do
    get project_url(name: "goal-diggers")
    assert_select ".room-nav .where", text: "Room 02 of 07"
  end

  test "every project renders as a room with its own metadata" do
    Portfolio::Content.projects.each do |project|
      get project_url(name: project[:slug])

      assert_response :success, "#{project[:slug]} should render"
      assert_select "section.room##{project[:slug]}"
      assert_select "title", text: /#{Regexp.escape(project[:name])}/
      assert_select "meta[name=description][content=?]", project[:description]
      assert_select "link[rel=canonical][href=?]", "https://sebb.ai/projects/#{project[:slug]}"
      assert_select "meta[property='og:image']"
      assert_nil response.headers["Set-Cookie"], "rooms should not set a session cookie"
    end
  end

  test "every page has one main heading, and rooms say who made them" do
    [ root_url, resume_url, field_record_url, hire_url ].each do |url|
      get url
      assert_select "h1", count: 1
    end
    Portfolio::Content.projects.each do |project|
      get project_url(name: project[:slug])
      assert_select "h1", count: 1, text: /#{project[:name]}/i
      assert_select ".room-credit", text: /devSebb \(Sebastian Burke\), a forward deployed engineer in Austin/
      assert_select ".film[data-nosnippet][aria-label]", count: 1
    end
  end

  test "search engines, AI assistants and older browsers are all let in" do
    [ "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/111.0.0.0 Safari/537.36",
      "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)", "Mozilla/5.0 (compatible; OAI-SearchBot/1.0)", "Mozilla/5.0 (compatible; ChatGPT-User/1.0)",
      "Mozilla/5.0 (compatible; ClaudeBot/1.0)", "Mozilla/5.0 (compatible; Claude-User/1.0)", "Mozilla/5.0 (compatible; PerplexityBot/1.0)",
      "Mozilla/5.0 (compatible; Googlebot/2.1)", "Mozilla/5.0 (compatible; bingbot/2.0)", "curl/8.0" ].each do |agent|
      get root_url, headers: { "User-Agent" => agent }
      assert_response :success, agent
    end
  end

  test "agents can read the site as Markdown, and it is never cached in place of a page" do
    get "/llms.txt"
    assert_equal "text/plain", response.media_type
    assert_includes response.body, "# devSebb (Sebastian Burke)"
    Portfolio::Content.projects.each { |project| assert_includes response.body, "https://sebb.ai/projects/#{project[:slug]}.md" }
    Portfolio::Content.cases.each { |item| assert_includes response.body, "https://sebb.ai/work/#{item[:slug]}.md" }
    assert_includes response.body, "https://sebb.ai/hire.md"
    assert_includes response.body, "OpenCode"

    { "/index.md" => "forward deployed engineer", "/resume.md" => "## Education", "/projects/noria.md" => "### What made it hard", "/field-record.md" => "### The factory floor schedule",
      "/hire.md" => "### What does a forward deployed engineer do?", "/work/order-preparation-agent.md" => "## The rules it can't break" }.each do |path, text|
      get path
      assert_equal "text/markdown", response.media_type, path
      assert_includes response.body, text
      assert_match(/no-store/, response.headers["Cache-Control"])
    end

    get project_url(name: "noria"), headers: { "Accept" => "text/markdown, text/html, */*" }
    assert_equal "text/markdown", response.media_type
    get project_url(name: "noria"), headers: { "Accept" => "text/html,application/xhtml+xml,*/*;q=0.8" }
    assert_equal "text/html", response.media_type
    get "/projects/missing.md"
    assert_response :not_found
  end

  test "structured data describes one person everywhere" do
    ids = [ root_url, resume_url, hire_url, field_record_url, project_url(name: "papayal") ].map do |url|
      get url
      data = JSON.parse(css_select("script[type='application/ld+json']").first.text)
      (data["mainEntity"] || data["creator"]).then { |person| [ person["@id"], person["name"] ] }
    end
    assert_equal [ [ "https://sebb.ai/#sebastian-burke", "Sebastian Burke" ] ], ids.uniq
  end

  test "a room's film renders alone and stays out of search" do
    project = Portfolio::Content.projects.first
    get project_film_url(name: project[:slug])

    assert_response :success
    assert_select "body.film-page section.room"
    assert_select "meta[name=robots][content=noindex]"
  end

  test "the Alias room opens on the app's Overview, never on a login" do
    get project_path("alias")
    assert_select "h1", text: "Alias"
    assert_select ".stage > .scene:first-child[data-title=Overview]"
    assert_no_match(/password|sign in|login/i, response.body)
  end

  test "Alias's sample months add up to the totals on its other screens" do
    get project_path("alias")
    months = css_select(".s-over .mo").map { |month| [ month["data-r"].to_i, month["data-p"].to_i ] }
    revenue, profit = months.transpose
    cents = ->(node) { node.text.delete("^0-9").to_i }
    company = css_select(".s-company .tiles .val").map(&cents)

    assert_equal 12, months.size
    assert_equal company[0], revenue.sum
    assert_equal company[1], profit.sum
    assert_equal css_select(".s-over .tiles .val").first(2).map(&cents), [ revenue.last, profit.last ]
    assert_equal cents[css_select(".s-company .flow .fh strong").first], profit[0..-2].sum
  end

  test "an address that leads nowhere gets a page of the site" do
    get project_url(name: "missing-project")
    assert_response :not_found
    assert_select "h1", text: "There's no room at this address"
    assert_select ".lost-rooms a", count: Portfolio::Content.projects.size
    assert_select "meta[name=robots][content=noindex]"
    assert_select "link[rel=canonical]", count: 0

    as_in_production do
      get "/nothing/here"
      assert_response :not_found
      assert_select ".lost-rooms a", count: Portfolio::Content.projects.size
      get "/wp-login.php"
      assert_response :not_found
      assert_empty response.body
    end
  end

  test "the plain error files are the site's own, and stand alone" do
    { "404" => "404", "422" => "422", "500" => "500", "406-unsupported-browser" => "406" }.each do |file, code|
      html = Rails.public_path.join("#{file}.html").read
      assert_includes html, ">#{code}</strong>"
      assert_includes html, "devSebb"
      assert_no_match(/<script|rails-default/, html)
    end
  end

  test "retired projects redirect permanently to the collection" do
    get "/projects/billdeck"
    assert_response :moved_permanently
    assert_redirected_to "/#projects"
  end

  test "sitemap lists the home page, the hire page, every system and every room" do
    get "/sitemap.xml"
    assert_response :success
    assert_includes response.body, "<loc>https://sebb.ai/</loc>"
    assert_includes response.body, "<loc>https://sebb.ai/hire</loc>"
    Portfolio::Content.cases.each { |item| assert_includes response.body, "https://sebb.ai/work/#{item[:slug]}</loc>" }
    Portfolio::Content.projects.each do |project|
      assert_includes response.body, "https://sebb.ai/projects/#{project[:slug]}</loc>"
    end
  end

  private

  def as_in_production
    config = Rails.application.env_config
    before = config.slice("action_dispatch.show_exceptions", "action_dispatch.show_detailed_exceptions")
    config.merge!("action_dispatch.show_exceptions" => :all, "action_dispatch.show_detailed_exceptions" => false)
    yield
  ensure
    config.merge!(before)
  end
end
