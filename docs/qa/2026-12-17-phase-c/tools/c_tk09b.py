from dev import *
start("TK09-run2")
m = mark(); tab("Communicate"); time.sleep(2); x = shot("04a-talk-again"); since(m)
p("  error still shown:", "could not be loaded" in x, "| custom:", "QA custom phrase" in x)
tap("Open chat", wait=1.5); field(0); typ("TK09 chat"); hidekbd(); tap("Send", exact=True, wait=1.5); shot("04-chat-works"); tap("Back", wait=1.5)
m = mark()
if find("Try again"): tap("Try again", wait=3)
x = shot("05-final"); since(m)
