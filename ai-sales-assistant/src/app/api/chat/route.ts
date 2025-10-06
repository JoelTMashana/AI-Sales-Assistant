import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

// Need this is the main end point that will be called at all times
// Need to think about how the applicaiton knows to make calls to other endpoints
// like search
// need to think about how RAG is going to have role in all this.
export async function POST(req: Request) {

}