require "yaml"

module Portfolio
  class Content
    FILE_PATH = Rails.root.join("config/content/portfolio.yml").freeze
    WORK_PATH = Rails.root.join("config/content/work.yml").freeze

    class << self
      def data
        return @data if !Rails.env.development? && @data

        raw = YAML.safe_load_file(FILE_PATH, permitted_classes: [], aliases: false) || {}
        Schema.validate!(raw)
        symbolized = raw.deep_symbolize_keys
        @data = symbolized unless Rails.env.development?
        symbolized
      end

      # The case pages, the hire page and the section on agents
      def work
        return @work if !Rails.env.development? && @work

        @work = YAML.safe_load_file(WORK_PATH, aliases: false).deep_symbolize_keys
      end

      def cases = work.fetch(:cases)
      def case_by_slug(slug) = cases.find { |item| item[:slug] == slug.to_s }
      def hire = work.fetch(:hire)
      def agents = work.fetch(:agents)

      def reload!
        @data = @work = nil
        data
      end

      def identity
        data.fetch(:identity)
      end

      def links
        data.fetch(:links)
      end

      def about
        data.fetch(:about)
      end

      def tech_stack
        data.fetch(:tech_stack)
      end

      def practice
        data.fetch(:practice)
      end

      def experience
        data.fetch(:experience)
      end

      def projects
        data.fetch(:projects)
      end

      def project_by_slug(slug)
        projects.find { |project| project[:slug] == slug.to_s }
      end

      def adjacent_projects(slug)
        all = projects
        idx = all.index { |p| p[:slug] == slug.to_s }
        return { prev: nil, next: nil } unless idx

        {
          prev: all[(idx - 1) % all.size],
          next: all[(idx + 1) % all.size]
        }
      end

      def resume
        data.fetch(:resume)
      end

      def contact
        data.fetch(:contact)
      end
    end
  end
end
