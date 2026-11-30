import html, unittest
from pathlib import Path
from secure_embed import render_secure_screen
class SecureScreenTest(unittest.TestCase):
    def test_sandbox_and_offline_policy(self):
        wrapper=render_secure_screen()
        self.assertIn('sandbox="allow-forms allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox"',wrapper)
        self.assertNotIn('allow-same-origin',wrapper)
        screen=html.unescape(wrapper)
        for text in ["connect-src 'none'", "form-action 'none'", "default-src 'none'", 'securitypolicyviolation', 'checkIsolation']:
            self.assertIn(text,screen)
        self.assertNotIn('SECURE_BOOTSTRAP',screen)
if __name__ == '__main__': unittest.main()
