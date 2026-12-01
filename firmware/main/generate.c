#include "homeai.h"
#include <string.h>
#include <math.h>
int home_generate(const char *prompt,const char *const *candidates,size_t count,char *out,size_t cap){
 if(!out||cap<2||cap>128)return 0;out[0]=0;if(!prompt||!candidates||count<1||count>32||!home_model_valid())return 0;
 size_t plen=strlen(prompt);if(!plen||plen>256)return 0;
 char context[385];memcpy(context,prompt,plen+1);out[0]=0;
 for(size_t i=0;i<cap-1;i++){float logits[27];if(!home_logits(context,logits)){out[0]=0;return 0;}
 int best=-1;for(size_t k=0;k<count;k++){const char*s=candidates[k];if(!s)return 0;size_t n=strlen(s);if(n<i||strncmp(s,out,i)!=0)continue;if(n==i)return 1;char ch=s[i];int id=ch==' '?0:ch-'a'+1;if(id<0||id>=27)return 0;if(best<0||logits[id]>logits[best]||(logits[id]==logits[best]&&id<best))best=id;}
 if(best<0)return 0;char ch=best?(char)('a'+best-1):' ';out[i]=ch;out[i+1]=0;context[plen+i]=ch;context[plen+i+1]=0;
 }
 for(size_t k=0;k<count;k++)if(strcmp(out,candidates[k])==0)return 1;
 out[0]=0;return 0;
}
