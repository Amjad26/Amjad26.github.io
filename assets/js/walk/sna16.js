/* SNA Lab 16: a Java socket connection between MyServer and MyClient */
(function () {
  const nodes = { cli: [90, 70, "MyClient", "client"], srv: [470, 70, "MyServer", "192.168.1.3:6666", "k"], net: [280, 70, "TCP", "port 6666"], out: [470, 180, "Server's terminal", ""] };
  const links = [["cli", "net"], ["net", "srv"], ["srv", "out"]];
  NET.mount(document.getElementById("walk"), {
    label: "Order", nodes, links, h: 220,
    stages: [{ id: "listen", label: "Listen" }, { id: "connect", label: "Connect" }, { id: "talk", label: "Send and read" }],
    legend: [["k", "Server"], ["p", "Connected"], ["c", "Refused"]],
    cases: {
      "Server first, then client": [
        { stage: "listen", title: "new ServerSocket(6666)", text: "MyServer claims port 6666 and prints that it is waiting; <code>ss.accept()</code> blocks: the program stops there until a client connects.", cls: { srv: "k on", out: "k" }, val: { srv: "waiting on 6666" }, term: [["root@server:~/java# java MyServer", "p"], "Server is waiting for a client on port 6666..."] },
        { stage: "connect", title: "new Socket(\"192.168.1.3\", 6666)", text: "The client opens a TCP connection (the three-way handshake). accept() returns a Socket for this client.", path: ["cli", "net", "srv"], tok: "SYN", cls: { cli: "p", srv: "p on" } },
        { stage: "talk", title: "out.writeUTF(\"Hello Server\")", text: "DataOutputStream writes the string as UTF-8 with its length in front; the client prints its own message and closes.", path: ["cli", "net", "srv"], tok: "Hello", cls: { cli: "p", srv: "p" }, term: [["root@client:~/javaclient# java MyClient", "p"], "Message sent to the server"] },
        { stage: "talk", title: "in.readUTF() on the server", text: "readUTF reads the length, then exactly that many bytes, and returns the string.", path: ["srv", "out"], tok: "print", cls: { srv: "p", out: "p on" }, term: [["root@server:~/java# java MyServer", "p"], "Server is waiting for a client on port 6666...", "Client connected from 192.168.1.3", "Message from client: Hello Server"] }],
      "Client first (no server)": [
        { stage: "connect", title: "new Socket(\"192.168.1.3\", 6666)", text: "Nothing listens on port 6666 yet, so the server's kernel answers the connection attempt with a reset.", path: ["cli", "net", "srv"], tok: "SYN", bad: true, cls: { srv: "dim" } },
        { stage: "talk", title: "java.net.ConnectException", text: "Start MyServer first: a client can only connect to a port that something is listening on. The firewall must also allow port 6666.", cls: { cli: "c", srv: "dim" }, term: [["root@client:~/javaclient# java MyClient", "p"], "Exception in thread \"main\" java.net.ConnectException: Connection refused"] }]
    }
  });
})();
