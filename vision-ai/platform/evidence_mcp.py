"""78. Read-only MCP tools and a deterministic local client over stdio."""
import asyncio
import json
import sys
from pathlib import Path
from mcp.server.fastmcp import FastMCP
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
from operations import evidence

server=FastMCP("synthetic-evidence")


@server.tool()
def inspect_event(event_id:str)->dict:
    """Look up an offline fixture S01 to S05, without write permission."""
    return evidence(event_id)


@server.tool()
def guidance(state:str)->str:
    """Return a suggestion from a fixed local review guide."""
    return {"REVIEW":"Check camera and contact independently.",
            "UNOBSERVED":"Verify the camera first.",
            "RESIDUAL":"Ask the operator to review.",
            "CLEAR":"Monitor.","WAIT_END":"Check the event timestamp."}.get(state,"Unknown")


async def demo():
    cfg=StdioServerParameters(command=sys.executable,args=[str(Path(__file__).resolve()),"--stdio"])
    async with stdio_client(cfg) as (rd,wr),ClientSession(rd,wr) as s:
        await s.initialize()
        names={t.name for t in (await s.list_tools()).tools}
        assert names=={"inspect_event","guidance"}
        r=await s.call_tool("inspect_event",{"event_id":"S02"})
        assert not r.isError
        facts=r.structuredContent or json.loads(r.content[0].text)
        assert facts["state"]=="REVIEW"
        answer=await s.call_tool("guidance",{"state":facts["state"]})
        print(facts,answer.content[0].text)


if __name__=="__main__":
    if "--stdio" in sys.argv:server.run(transport="stdio")
    else:asyncio.run(demo())
