class PagesController < ApplicationController
  before_action :prefer_markdown, only: %i[home resume field_record project work hire]

  def home
    return render_markdown(Portfolio::Markdown.home) if request.format.md?

    @identity = Portfolio::Content.identity
    @links = Portfolio::Content.links
    @about = Portfolio::Content.about
    @practice = Portfolio::Content.practice
    @tech_stack = Portfolio::Content.tech_stack
    @agents = Portfolio::Content.agents
    @experience = Portfolio::Content.experience
    @projects = Portfolio::Content.projects
    @contact_meta = Portfolio::Content.contact
    @meta = { structured_data: helpers.profile_structured_data(@links), markdown: "/index.md" }
  end

  def resume
    return render_markdown(Portfolio::Markdown.resume) if request.format.md?
    return send_resume_pdf if request.format.pdf?

    @identity = Portfolio::Content.identity
    @person = @identity[:person]
    @links = Portfolio::Content.links
    @resume = Portfolio::Content.resume
    @meta = {
      title: "Sebastian Burke (devSebb): resume, forward deployed engineer in Austin",
      description: "One-page resume of Sebastian Burke (devSebb), forward deployed engineer and applied AI engineer in Austin, Texas. " \
                   "Experience, projects, skills and education, with a PDF to download.",
      path: resume_path,
      structured_data: helpers.profile_structured_data(Portfolio::Content.links, path: resume_path),
      markdown: "/resume.md"
    }
  end

  # One system, told in full, with a small working model of it
  def work
    @case = Portfolio::Content.case_by_slug(params[:slug])
    return render_not_found unless @case
    return render_markdown(page_as_markdown("pages/work") + "\n") if request.format.md?

    @others = Portfolio::Content.cases - [ @case ]
    @meta = {
      title: "#{@case[:seo_title]} · devSebb",
      description: @case[:description],
      path: work_path(@case[:slug]),
      image: "og/work-#{@case[:slug]}.jpg",
      type: "article",
      structured_data: helpers.case_structured_data(@case),
      markdown: "/work/#{@case[:slug]}.md"
    }
  end

  def hire
    @hire = Portfolio::Content.hire
    @cases = Portfolio::Content.cases
    return render_markdown(page_as_markdown("pages/hire") + "\n") if request.format.md?

    @meta = {
      title: @hire[:seo_title],
      description: @hire[:description],
      path: hire_path,
      image: "og/hire.jpg",
      structured_data: helpers.profile_structured_data(Portfolio::Content.links, path: hire_path),
      markdown: "/hire.md"
    }
  end

  # One sheet for a person who runs an operation: its own layout, paper and type.
  def field_record
    return render_markdown(page_as_markdown("pages/field_record") + "\n") if request.format.md?

    @meta = {
      title: "Sebastian Burke, forward deployed engineer: field record",
      description: "I go inside your operation and ship the AI it runs on. " \
                   "Five systems with their numbers, how I run agents, and how an engagement works.",
      path: field_record_path,
      image: "og/field-record.jpg",
      structured_data: helpers.profile_structured_data(Portfolio::Content.links, path: field_record_path),
      markdown: "/field-record.md"
    }
    cacheable_page
    render layout: "field_record"
  end

  # A project page is a "room": its own layout, palette, fonts and scripts.
  def project
    return render_not_found unless load_room
    return render_markdown(Portfolio::Markdown.project(@project, page_as_markdown("pages/room"))) if request.format.md?

    @meta = {
      title: "#{@project[:name]}: #{@project[:tagline]}, by devSebb (Sebastian Burke)",
      description: @project[:description],
      path: project_path(@project[:slug]),
      image: "og/#{@project[:slug]}.jpg",
      type: "article",
      structured_data: helpers.project_structured_data(@project),
      markdown: "/projects/#{@project[:slug]}.md"
    }
    cacheable_page
    render "pages/room", layout: "room"
  end

  # The same room reduced to its film, embedded by the home page reel.
  def film
    return render_not_found unless load_room

    cacheable_page
    render "pages/room", layout: "film"
  end

  def sitemap
    updated = Portfolio::Content.identity[:updated]
    @pages = { root_path => updated[:home], hire_path => Portfolio::Content.hire[:updated], field_record_path => updated[:field_record], resume_path => updated[:resume] }
    Portfolio::Content.cases.each { |item| @pages[work_path(item[:slug])] = item[:updated] }
    Portfolio::Content.projects.each { |project| @pages[project_path(project[:slug])] = project[:updated] }
    cacheable_page
    render formats: :xml, layout: false
  end

  private

  # Rails reads any list with "*/*" in it as a browser's, so an agent that lists Markdown first is checked for here
  def prefer_markdown
    request.format = :md if request.headers["Accept"].to_s.include?("text/markdown")
  end

  # Never stored by a shared cache: a page and its Markdown can have the same address
  def render_markdown(text)
    request.session_options[:skip] = true
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["Vary"] = "Accept"
    response.headers["X-Robots-Tag"] = "noindex"
    render plain: text, content_type: request.path.end_with?(".txt") ? "text/plain" : "text/markdown"
  end

  # Printed from this same page by script/resume_pdf. Search engines should list the page, not the file
  def send_resume_pdf
    response.headers["X-Robots-Tag"] = "noindex"
    send_file Rails.root.join("config/content/resume.pdf"), type: "application/pdf", disposition: "inline",
                                                            filename: "Sebastian-Burke-Forward-Deployed-Engineer-Resume.pdf"
  end

  def page_as_markdown(template)
    Portfolio::Markdown.from_html(render_to_string(template, formats: :html, layout: false))
  end

  def load_room
    @project = Portfolio::Content.project_by_slug(params[:name])
    return false unless @project

    @projects = Portfolio::Content.projects
    @adjacent = Portfolio::Content.adjacent_projects(@project[:slug])
    @position = @projects.index(@project) + 1
    true
  end

  # Rooms carry no forms and no flash, so they skip the session cookie and
  # can be cached by the browser and the edge.
  def cacheable_page
    request.session_options[:skip] = true
    expires_in 10.minutes, public: true
  end
end
