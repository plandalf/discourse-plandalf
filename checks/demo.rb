# frozen_string_literal: true

abort unless Rails.env.development? && Socket.gethostname == "discourse"
SiteSetting.disable_emails = "yes"
SiteSetting.content_security_policy = true
SiteSetting.content_security_policy_report_only = false
SiteSetting.login_required = false
SiteSetting.title = "Aperture School"
SiteSetting.force_hostname = "127.0.0.1"
SiteSetting.port = "18941"
theme = Theme.find_by(name: "Plandalf", component: true)
if ENV["DEMO_ACTION"] == "remove"
  theme&.destroy!
  exit
end
theme = RemoteTheme.update_zipped_theme("/tmp/plandalf.tar.gz", "plandalf.tar.gz", theme_id: theme&.id)
parent = Theme.find_default
parent.add_relative_theme!(:child, theme) unless parent.child_themes.exists?(theme.id)
theme.update_setting(:default_mode, "test")
theme.update_setting(:plandalf_host, "webflow-review-studio.plandalf.dev")
theme.save!

def demo_user(name)
  existing = User.find_by(username: name)
  return existing if existing
  password = SecureRandom.hex(24)
  user = User.create!(username: name, email: "#{name}@example.com", password: password, active: true, approved: true)
  user.email_tokens.update_all(confirmed: true)
  user.activate
  File.open("/tmp/admin.txt", "a", 0600) { |file| file.puts "#{name} #{password}" }
  user
end

admin = demo_user("aperture_admin")
admin.grant_admin! unless admin.admin?
member = demo_user("aperture_member")
blocks = {
  "Photography course bundle" => "[wrap=plandalf kind=button id=photography-course-bundle-ZJqYbR5lP36 frame=modal]\n[Join for $249](https://webflow-review-studio.plandalf.dev/o/photography-course-bundle-ZJqYbR5lP36)\n[/wrap]",
  "Checkout" => "[wrap=plandalf kind=checkout id=photography-course-bundle-ZJqYbR5lP36]\n[Open the checkout](https://webflow-review-studio.plandalf.dev/o/photography-course-bundle-ZJqYbR5lP36)\n[/wrap]",
  "Deadline timer" => "[wrap=plandalf kind=timer id=sale frame=inline]\nThis post has a countdown. Open it on the forum to see the time left.\n[/wrap]"
}
blocks["Member example"] = blocks.values.join("\n\n")
blocks["Course overview"] = "Start with the lesson on natural light."
blocks.each do |name, body|
  title = "Aperture School • #{name}"
  next if Topic.exists?(title: title)
  author = name == "Member example" ? member : admin
  PostCreator.create!(author, title: title, category: Category.find_by(name: "General").id, raw: "Example photography course for $249.\n\n#{body}", skip_validations: true)
end
