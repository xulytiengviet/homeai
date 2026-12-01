#include "homeai.h"
#include "fixtures.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>
int main(void){assert(home_model_valid());float l[27];assert(home_logits("washer status running yes zz ",l));assert(!home_logits("!",l));for(size_t i=0;i<sizeof(fixtures)/sizeof(fixtures[0]);i++){const char *c[]={fixtures[i].a,fixtures[i].b};char out[128];assert(home_generate(fixtures[i].frame,c,2,out,sizeof(out)));if(strcmp(out,fixtures[i].expected)){fprintf(stderr,"parity fixture %zu: %s != %s\n",i,out,fixtures[i].expected);return 1;}}puts("PASS portable C / JS exact constrained parity on 6 appliance fixtures");return 0;}
