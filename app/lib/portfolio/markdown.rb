module Portfolio
  # The site as plain Markdown, for AI agents and anyone who prefers text. It is written from the same
  # content file as the pages, so the two cannot disagree.
  # Served at /llms.txt, at any page's address plus ".md", and to clients that ask for text/markdown.
  class Markdown
    SITE = ApplicationHelper::SITE_URL

    class << self
      def home
        [
          "# devSebb (Sebastian Burke)",
          "> #{person[:summary]}",
          Content.about[:paragraphs].drop(1),
          "## Contact",
          "- Email: contact@sebb.ai\n- Form: #{SITE}/#contact\n- GitHub: #{links[:github]}\n- LinkedIn: #{links[:linkedin]}\n- X: #{links[:x]}",
          "## Services",
          Content.practice[:items].map { |item| "- **#{item[:title]}**: #{item[:body]} #{item[:proofs].map { |value, text| "#{value} #{text}." }.join(" ")}" }.join("\n"),
          "## Systems in production",
          Content.cases.map { |item| "- [#{item[:name]}](#{SITE}/work/#{item[:slug]}.md): #{item[:short]}" }.join("\n"),
          "## #{Content.agents[:heading]}", Content.agents[:lead],
          Content.agents[:crews].map { |crew| "- **#{crew[:name]}**, #{crew[:role].downcase_first}: #{crew[:text]}" }.join("\n"),
          "## Tools",
          Content.tech_stack.map { |group| "- **#{group[:name]}**: #{group[:items].map { |tool| tool[:name] }.join(", ")}" }.join("\n"),
          "## Projects",
          Content.projects.map { |project| "- [#{project[:name]}](#{SITE}/projects/#{project[:slug]}.md): #{project[:description]} Role: #{project[:role]}." }.join("\n"),
          "## Experience",
          Content.experience.map { |job| "- **#{job[:title]}** (#{job[:date_label]}): #{job[:summary]}" }.join("\n"),
          "## More",
          "- [Hire a forward deployed engineer in Austin: how it runs, ways to work, questions](#{SITE}/hire.md)\n- [Resume](#{SITE}/resume.md)\n- [Field record: systems in production, with their numbers](#{SITE}/field-record.md)"
        ].flatten.join("\n\n") + "\n"
      end

      def resume
        resume = Content.resume
        [
          "# Resume of devSebb (Sebastian Burke)", person[:summary], resume[:summary],
          "## Experience", resume[:experience].map { |entry| entry_text(entry) },
          "## Projects", resume[:projects].map { |entry| entry_text(entry) },
          "## Skills", resume[:skills].map { |group| "- **#{group[:name]}**: #{group[:text]}" }.join("\n"),
          "## Education", resume[:education].map { |entry| entry_text(entry) },
          "Full page: #{SITE}/resume\nPDF: #{SITE}/resume.pdf"
        ].flatten.join("\n\n") + "\n"
      end

      def project(project, page = nil)
        facts = [ [ "Role", project[:role] ], [ "Year", project[:year] ], *project[:facts], [ "Technologies", project[:technologies].join(", ") ] ]
        facts << [ "Website", project[:link] ] if project[:link].present?
        [
          "# #{project[:name]}: #{project[:tagline]}", project[:description], project[:blurb],
          facts.map { |label, value| "- #{label}: #{value}" }.join("\n"),
          "Built by devSebb (Sebastian Burke), forward deployed engineer in Austin, Texas. Contact: contact@sebb.ai",
          "Full page: #{SITE}/projects/#{project[:slug]}", page&.sub(/\A.*?(?=^### )/m, "")
        ].compact.join("\n\n") + "\n"
      end

      # The words of a finished page. Pictures, buttons and the made-up screens inside the demos are left out.
      def from_html(html)
        page = Nokogiri::HTML5.fragment(html)
        page.css("script, style, svg, button, header.bar, nav, .needs-js, [aria-hidden=true], [data-nosnippet]").remove
        page.css("a[href]").each do |link|
          link.content = "[#{link.text.squish}](#{URI.join(SITE, link["href"])})" unless link["href"].start_with?("#")
        end
        page.css("h1, h2, h3, h4, p, li, dt, dd, blockquote").reduce(+"") do |text, node|
          words = node.text.squish
          next text if words.empty? || node.ancestors("li, dd, blockquote").any?

          text << case node.name
          when /h(\d)/ then "\n\n#{"#" * $1.to_i} #{words}"
          when "li" then "\n- #{words}"
          when "dt" then "\n- #{words}:"
          when "dd" then " #{words}"
          else "\n\n#{words}"
          end
        end.strip
      end

      private

      def person = Content.identity[:person]
      def links = Content.links

      def entry_text(entry)
        dates = [ entry[:kind], entry[:date_label] ].compact.join(", ").presence&.then { |text| " (#{text})" }
        lines = [ entry[:award], entry[:link], entry[:note] ].compact +
                Array(entry[:bullets]).map { |bullet| bullet.is_a?(Hash) ? "**#{bullet[:lead]}** #{bullet[:text]}" : bullet }
        [ "### #{[ entry[:title], entry[:company] ].compact.join(", ")}#{dates}", lines.map { |line| "- #{line}" }.join("\n").presence ].compact
      end
    end
  end
end
