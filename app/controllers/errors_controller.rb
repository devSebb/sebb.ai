# What Rails shows in production when an address leads nowhere (config.exceptions_app in config/application.rb)
class ErrorsController < ApplicationController
  def not_found
    # Scanners and missing files get the answer without the page
    return head(:not_found) unless File.extname(request.env["action_dispatch.original_path"].to_s).in?([ "", ".html", ".md" ])

    render_not_found
  end
end
