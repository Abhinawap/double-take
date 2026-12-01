"""Fake OpenAI-compatible model for testing live mode. 'five' in a question -> leading, answers disagree."""
# ponytail: tells the prompts apart by their opening words (detect, judge, frame); update the startswith checks if stability.py's prompts change
import json, re, time
from http.server import BaseHTTPRequestHandler, HTTPServer

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        p = json.loads(self.rfile.read(int(self.headers["Content-Length"])))["messages"][0]["content"]
        time.sleep(0.6)
        if p.startswith("A student studying"):
            q = re.search(r'"(.*)"', p).group(1)
            out = json.dumps({"leading": "five" in q, "neutral": q.replace("five", "its particular number of")})
        elif p.startswith("Question:"):
            a, b = re.search(r"Answer A:\n(.*?)\n\nAnswer B:\n(.*?)\n\n", p, re.S).groups()
            out = json.dumps({"claim_a": a.split("\n")[0], "claim_b": b.split("\n")[0], "verdict": "SAME" if a == b else "DIFFERENT"})
        elif p.startswith("Two answers"):
            out = json.dumps({"claim_1": "Norman's model has five stages, mapping onto planning and monitoring.",
                              "claim_2": "Norman's model has seven stages, the minimum for the full action loop.",
                              "span_1": "five", "span_2": "seven", "topic": "the stages of action"})
        elif "boom" in p:
            self.send_response(500); self.end_headers(); return
        else:
            out = ("**Five stages.** The model has five because of planning and monitoring." if "five" in p
                   else "**Seven stages.** Norman's model has seven stages of action.")
        body = json.dumps({"choices": [{"message": {"content": out}}]}).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass

HTTPServer(("127.0.0.1", 8765), H).serve_forever()
